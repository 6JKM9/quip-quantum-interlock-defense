import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./Gameplay.css";
import {
  playBossWarning,
  configureAudio,
  playEnemyDefeated,
  playEnemyHit,
  playGameOver,
  playShieldActivate,
  playTowerFire,
  playTowerPlaced,
  playUiClick,
  playVaultDamage,
  playVictory,
  playWaveClear,
  playWaveStart,
  startGameMusic,
  stopGameMusic,
} from "./audioHooks";
import {
  BUILD_SOCKETS,
  ENEMY_TYPES,
  PATH_POINTS,
  TOWER_TYPES,
  USEFUL_WORK_TASKS,
  WAVES,
} from "./gameData";
import {
  calculateTowerStats,
  distance,
  enemyReachedEnd,
  findNearestEnemyInRange,
  getPathLength,
  getPositionOnPath,
} from "./gameMath";
import type {
  EnemyInstance,
  GamePhase,
  Projectile,
  RuntimeState,
  TowerInstance,
  TowerType,
  VisualEffect,
} from "./gameTypes";
import Battlefield from "./components/Battlefield";
import BuildPanel from "./components/BuildPanel";
import Hud from "./components/Hud";
import InfoPanel from "./components/InfoPanel";
import ResultScreen from "./components/ResultScreen";
import UsefulWorkModal from "./components/UsefulWorkModal";

type GameplayProps = {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  onReturnToMenu: () => void;
};

const SHIELD_COST = 180;
const SHIELD_DURATION = 8;
const SHIELD_COOLDOWN = 25;
const USEFUL_WORK_WAVE_NUMBERS = [3, 6, 9, 12, 15, 18, 21, 24];
const COMBO_WINDOW = 3.2;

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

function formatLogTime(simTime: number): string {
  const seconds = Math.max(0, Math.floor(simTime));
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function createInitialRuntime(): RuntimeState {
  return {
    runId: makeId("run"),
    credits: 450,
    vaultHealth: 100,
    score: 0,
    currentWave: 1,
    waveActive: false,
    enemies: [],
    towers: [],
    projectiles: [],
    effects: [],
    spawnQueue: [],
    nextSpawnAt: 0,
    simTime: 0,
    shieldUntil: 0,
    shieldCooldownUntil: 0,
    vaultHitUntil: 0,
    portalPulseUntil: 0,
    stageShakeUntil: 0,
    wavePulseUntil: 0,
    shieldBurstUntil: 0,
    comboCount: 0,
    comboUntil: 0,
    stats: {
      creditsEarned: 0,
      enemiesDefeated: 0,
      tasksVerified: 0,
      wavesCleared: 0,
    },
  };
}

function Gameplay({ musicEnabled, sfxEnabled, onReturnToMenu }: GameplayProps) {
  const runtimeRef = useRef<RuntimeState>(createInitialRuntime());
  const phaseRef = useRef<GamePhase>("playing");
  const speedRef = useRef<1 | 2>(1);
  const lastFrameRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const usedTaskIdsRef = useRef<Set<string>>(new Set());
  const [, forceRender] = useState(0);
  const [phase, setPhase] = useState<GamePhase>("playing");
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [selectedBuild, setSelectedBuild] = useState<TowerType | null>(null);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(null);
  const [activeTaskId, setActiveTaskId] = useState(USEFUL_WORK_TASKS[0].id);
  const [taskResult, setTaskResult] = useState<"correct" | "wrong" | null>(null);
  const [banner, setBanner] = useState<string | null>("Defense grid ready");
  const [logEntries, setLogEntries] = useState<string[]>([
    "00:00 Vault interlock initialized.",
    "00:00 Build compute nodes and start Wave 1.",
  ]);
  const pathLength = useMemo(() => getPathLength(PATH_POINTS), []);

  useEffect(() => {
    configureAudio({ musicEnabled, sfxEnabled });
    if (musicEnabled) {
      startGameMusic();
    }

    return () => stopGameMusic();
  }, [musicEnabled, sfxEnabled]);

  const sync = useCallback(() => {
    forceRender((version) => version + 1);
  }, []);

  const setGamePhase = useCallback((nextPhase: GamePhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const addLog = useCallback((message: string) => {
    setLogEntries((entries) => [`${formatLogTime(runtimeRef.current.simTime)} ${message}`, ...entries].slice(0, 5));
  }, []);

  const showBanner = useCallback((message: string) => {
    setBanner(message);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => setBanner(null), 1800);
  }, []);

  const pickUsefulWorkTaskId = useCallback(() => {
    const used = usedTaskIdsRef.current;
    if (used.size >= USEFUL_WORK_TASKS.length) {
      used.clear();
    }

    const availableTasks = USEFUL_WORK_TASKS.filter((task) => !used.has(task.id));
    const task = availableTasks[Math.floor(Math.random() * availableTasks.length)] ?? USEFUL_WORK_TASKS[0];
    used.add(task.id);
    return task.id;
  }, []);

  const finishWave = useCallback((waveNumber: number) => {
    const runtime = runtimeRef.current;
    runtime.waveActive = false;
    runtime.stats.wavesCleared = waveNumber;
    runtime.wavePulseUntil = runtime.simTime + 0.65;
    showBanner(`Wave ${waveNumber} cleared`);
    playWaveClear();
    addLog(`Wave ${waveNumber} cleared.`);

    if (waveNumber === WAVES.length) {
      playVictory();
      setGamePhase("victory");
      return;
    }

    runtime.currentWave = waveNumber + 1;
    if (USEFUL_WORK_WAVE_NUMBERS.includes(waveNumber)) {
      setActiveTaskId(pickUsefulWorkTaskId());
      setTaskResult(null);
      setGamePhase("useful-work");
    }
  }, [addLog, pickUsefulWorkTaskId, setGamePhase, showBanner]);

  useEffect(() => {
    let animationFrame = 0;

    const tick = (timestamp: number) => {
      const runtime = runtimeRef.current;
      const previous = lastFrameRef.current ?? timestamp;
      const rawDelta = Math.min(0.05, Math.max(0, (timestamp - previous) / 1000));
      lastFrameRef.current = timestamp;

      if (phaseRef.current === "playing") {
        const delta = rawDelta * speedRef.current;
        runtime.simTime += delta;

        if (runtime.waveActive) {
          const wave = WAVES[runtime.currentWave - 1];

          while (runtime.spawnQueue.length > 0 && runtime.simTime >= runtime.nextSpawnAt) {
            const type = runtime.spawnQueue.shift();
            if (!type) {
              break;
            }
            const definition = ENEMY_TYPES[type];
            runtime.enemies.push({
              id: makeId("enemy"),
              type,
              hp: definition.hp,
              maxHp: definition.hp,
              pathDistance: 0,
              hitUntil: 0,
            });
            runtime.nextSpawnAt += wave.spawnInterval;
          }

          const remainingEnemies: EnemyInstance[] = [];
          for (const enemy of runtime.enemies) {
            const definition = ENEMY_TYPES[enemy.type];
            enemy.pathDistance += definition.speed * delta;
            if (enemyReachedEnd(enemy.pathDistance, pathLength)) {
              const shielded = runtime.simTime < runtime.shieldUntil;
              const damage = definition.vaultDamage * (shielded ? 0.3 : 1);
              runtime.vaultHealth = Math.max(0, runtime.vaultHealth - damage);
              runtime.vaultHitUntil = runtime.simTime + 0.35;
              runtime.stageShakeUntil = runtime.simTime + 0.28;
              playVaultDamage();
              runtime.effects.push({
                id: makeId("vault-hit"),
                kind: "vault-damage",
                position: {
                  x: PATH_POINTS[PATH_POINTS.length - 1].x,
                  y: PATH_POINTS[PATH_POINTS.length - 1].y - 62,
                },
                color: shielded ? "#35d9d1" : "#e14c5b",
                createdAt: runtime.simTime,
                duration: 0.75,
                size: shielded ? 18 : 24,
                text: `-${Math.ceil(damage)}`,
              });
              addLog(`${definition.name} struck the vault for ${Math.ceil(damage)}.`);
            } else {
              remainingEnemies.push(enemy);
            }
          }
          runtime.enemies = remainingEnemies;

          if (runtime.vaultHealth <= 0) {
            runtime.waveActive = false;
            playGameOver();
            setGamePhase("game-over");
          } else {
            const enemyPositions = new Map(
              runtime.enemies.map((enemy) => [enemy.id, getPositionOnPath(PATH_POINTS, enemy.pathDistance)]),
            );
            const stealthRevealed = new Set<string>();

            for (const tower of runtime.towers) {
              if (tower.type !== "canary") {
                continue;
              }
              const socket = BUILD_SOCKETS.find((item) => item.id === tower.socketId);
              if (!socket) {
                continue;
              }
              const stats = calculateTowerStats(tower, runtime.towers);
              for (const enemy of runtime.enemies) {
                const position = enemyPositions.get(enemy.id);
                if (position && ENEMY_TYPES[enemy.type].stealth && distance(socket, position) <= stats.range) {
                  stealthRevealed.add(enemy.id);
                }
              }
            }

            for (const tower of runtime.towers) {
              const socket = BUILD_SOCKETS.find((item) => item.id === tower.socketId);
              if (!socket) {
                continue;
              }
              const definition = TOWER_TYPES[tower.type];
              const stats = calculateTowerStats(tower, runtime.towers);
              if (runtime.simTime - tower.lastShotAt < stats.fireRate) {
                continue;
              }

              const target = findNearestEnemyInRange(
                socket,
                stats.range,
                runtime.enemies,
                enemyPositions,
                tower.type === "canary",
                stealthRevealed,
                runtime.simTime,
              );
              if (!target || target.hp <= 0) {
                continue;
              }

              const targetPosition = enemyPositions.get(target.id);
              if (!targetPosition) {
                continue;
              }
              const targetDefinition = ENEMY_TYPES[target.type];
              const armorMultiplier = targetDefinition.armored && tower.type !== "qpu" ? 0.68 : 1;
              const damage = stats.damage * armorMultiplier;
              target.hp -= damage;
              target.hitUntil = runtime.simTime + 0.18;
              tower.lastShotAt = runtime.simTime;
              tower.attackFlashUntil = runtime.simTime + 0.2;
              if (damage >= 28 || targetDefinition.boss) {
                runtime.stageShakeUntil = Math.max(runtime.stageShakeUntil, runtime.simTime + 0.12);
              }
              playTowerFire(tower.type);
              playEnemyHit(target.type);
              runtime.effects.push({
                id: makeId("hit"),
                kind: "hit",
                position: { x: targetPosition.x, y: targetPosition.y - 8 },
                color: definition.color,
                createdAt: runtime.simTime,
                duration: 0.42,
                size: tower.type === "qpu" ? 18 : 13,
                text: `-${Math.round(damage)}`,
              });
              runtime.projectiles.push({
                id: makeId("impact"),
                kind: "impact",
                color: definition.color,
                from: targetPosition,
                to: targetPosition,
                createdAt: runtime.simTime,
                duration: 0.26,
                size: tower.type === "qpu" ? 24 : 14,
              });

              const projectile: Projectile = {
                id: makeId("shot"),
                kind: definition.projectile,
                color: definition.color,
                from: { x: socket.x, y: socket.y - 28 },
                to: { x: targetPosition.x, y: targetPosition.y - 8 },
                createdAt: runtime.simTime,
                duration: definition.projectile === "beam" ? 0.18 : definition.projectile === "bolt" ? 0.14 : 0.28,
                size: definition.projectile === "radar" ? 30 : definition.projectile === "pulse" ? 24 : 5,
              };
              runtime.projectiles.push(projectile);
            }

            const defeated = runtime.enemies.filter((enemy) => enemy.hp <= 0);
            if (defeated.length > 0) {
              for (const enemy of defeated) {
                const definition = ENEMY_TYPES[enemy.type];
                const position = enemyPositions.get(enemy.id);
                const comboContinues = runtime.simTime <= runtime.comboUntil;
                runtime.comboCount = comboContinues ? runtime.comboCount + 1 : 1;
                runtime.comboUntil = runtime.simTime + COMBO_WINDOW;
                const comboBonus = runtime.comboCount >= 2 ? runtime.comboCount * 5 : 0;
                runtime.credits += definition.reward;
                runtime.score += definition.score + comboBonus;
                runtime.stats.creditsEarned += definition.reward;
                runtime.stats.enemiesDefeated += 1;
                playEnemyDefeated(enemy.type);
                if (position) {
                  const effectColor = definition.boss ? "#d8c7ff" : "#8defe8";
                  runtime.projectiles.push({
                    id: makeId("impact"),
                    kind: "impact",
                    color: effectColor,
                    from: position,
                    to: position,
                    createdAt: runtime.simTime,
                    duration: 0.42,
                    size: definition.boss ? 44 : 22,
                  });
                  const effects: VisualEffect[] = [
                    {
                      id: makeId("defeat"),
                      kind: "defeat",
                      position,
                      color: effectColor,
                      createdAt: runtime.simTime,
                      duration: 0.58,
                      size: definition.boss ? 34 : 20,
                    },
                    {
                      id: makeId("credit"),
                      kind: "credit",
                      position: { x: position.x, y: position.y - 20 },
                      color: "#75910f",
                      createdAt: runtime.simTime,
                      duration: 0.9,
                      size: 12,
                      text: `+${definition.reward}`,
                    },
                  ];
                  if (runtime.comboCount >= 2) {
                    effects.push({
                      id: makeId("combo"),
                      kind: "wave",
                      position: { x: position.x, y: position.y - 42 },
                      color: "#35d9d1",
                      createdAt: runtime.simTime,
                      duration: 0.75,
                      size: 16,
                      text: `COMBO x${runtime.comboCount}`,
                    });
                  }
                  runtime.effects.push(...effects);
                  if (definition.boss) {
                    runtime.stageShakeUntil = runtime.simTime + 0.42;
                  }
                }
              }
              runtime.enemies = runtime.enemies.filter((enemy) => enemy.hp > 0);
            }

            if (runtime.spawnQueue.length === 0 && runtime.enemies.length === 0) {
              finishWave(runtime.currentWave);
            }
          }
        }

        runtime.effects = runtime.effects.filter(
          (effect) => runtime.simTime - effect.createdAt <= effect.duration,
        );
        runtime.projectiles = runtime.projectiles.filter(
          (projectile) => runtime.simTime - projectile.createdAt <= projectile.duration,
        );
      }

      sync();
      animationFrame = window.requestAnimationFrame(tick);
    };

    animationFrame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [addLog, finishWave, pathLength, setGamePhase, sync]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  const runtime = runtimeRef.current;
  const selectedTower = runtime.towers.find((tower) => tower.id === selectedTowerId) ?? null;
  const selectedStats = selectedTower ? calculateTowerStats(selectedTower, runtime.towers) : null;
  const shieldActive = runtime.simTime < runtime.shieldUntil;
  const shieldCooldown = Math.max(0, runtime.shieldCooldownUntil - runtime.simTime);
  const stageShake = runtime.stageShakeUntil > runtime.simTime;
  const wavePulse = runtime.wavePulseUntil > runtime.simTime;
  const vaultLow = runtime.vaultHealth <= 30;
  const activeTask = USEFUL_WORK_TASKS.find((task) => task.id === activeTaskId) ?? USEFUL_WORK_TASKS[0];
  const comboActive = runtime.comboUntil > runtime.simTime && runtime.comboCount >= 2;
  const comboProgress = comboActive ? ((runtime.comboUntil - runtime.simTime) / COMBO_WINDOW) * 100 : 0;
  const networkEfficiency =
    comboActive && runtime.comboCount >= 8
      ? "Quantum Flow"
      : comboActive && runtime.comboCount >= 5
        ? "High Throughput"
        : comboActive
          ? "Optimized"
          : runtime.vaultHealth <= 30
            ? "Stabilizing"
            : "Stable";
  const currentWaveDefinition = WAVES[runtime.currentWave - 1];
  const bannerEyebrow = runtime.waveActive
    ? `Wave ${runtime.currentWave} in progress`
    : phase === "playing"
      ? "Defense grid"
      : "Simulation status";

  const handleStartWave = () => {
    if (runtime.waveActive || phase !== "playing") {
      return;
    }
    const wave = WAVES[runtime.currentWave - 1];
    runtime.spawnQueue = [...wave.enemies];
    runtime.waveActive = true;
    runtime.nextSpawnAt = runtime.simTime + 0.3;
    runtime.portalPulseUntil = runtime.simTime + 1.2;
    runtime.wavePulseUntil = runtime.simTime + 0.7;
    const hasBoss = wave.enemies.some((type) => ENEMY_TYPES[type].boss);
    if (hasBoss) {
      runtime.stageShakeUntil = runtime.simTime + 0.45;
      runtime.effects.push({
        id: makeId("boss-warning"),
        kind: "boss",
        position: { x: 105, y: 330 },
        color: "#e14c5b",
        createdAt: runtime.simTime,
        duration: 1,
        size: 44,
        text: "BOSS",
      });
      playBossWarning();
      showBanner(`WARNING: ${wave.label} approaching`);
    } else {
      showBanner(`Wave ${runtime.currentWave} Incoming`);
    }
    playWaveStart();
    addLog(`Wave ${runtime.currentWave} started: ${wave.label}.`);
    sync();
  };

  const handleSocketClick = (socketId: number) => {
    const occupied = runtime.towers.find((tower) => tower.socketId === socketId);
    if (occupied) {
      playUiClick();
      setSelectedTowerId(occupied.id);
      setSelectedBuild(null);
      return;
    }
    if (!selectedBuild) {
      addLog("Select a compute node before choosing a socket.");
      return;
    }
    const definition = TOWER_TYPES[selectedBuild];
    if (runtime.credits < definition.cost) {
      runtime.effects.push({
        id: makeId("build-warning"),
        kind: "vault-damage",
        position: BUILD_SOCKETS.find((item) => item.id === socketId) ?? { x: 500, y: 80 },
        color: "#e14c5b",
        createdAt: runtime.simTime,
        duration: 0.75,
        size: 14,
        text: "Need credits",
      });
      addLog("Not enough QUIP Credits.");
      return;
    }
    runtime.credits -= definition.cost;
    playTowerPlaced();
    runtime.towers.push({
      id: makeId("tower"),
      type: selectedBuild,
      socketId,
      level: 1,
      totalInvested: definition.cost,
      lastShotAt: -10,
      attackFlashUntil: 0,
      placedAt: runtime.simTime,
      upgradedAt: 0,
    });
    const socket = BUILD_SOCKETS.find((item) => item.id === socketId);
    if (socket) {
      runtime.effects.push({
        id: makeId("placement"),
        kind: "placement",
        position: socket,
        color: definition.color,
        createdAt: runtime.simTime,
        duration: 0.65,
        size: 34,
      });
    }
    addLog(`${definition.name} deployed.`);
    setSelectedBuild(null);
    sync();
  };

  const handleUpgrade = () => {
    if (!selectedTower || selectedTower.level === 3) {
      return;
    }
    const definition = TOWER_TYPES[selectedTower.type];
    const cost = selectedTower.level === 1 ? Math.ceil(definition.cost * 0.7) : definition.cost;
    if (runtime.credits < cost) {
      addLog("Not enough QUIP Credits.");
      return;
    }
    runtime.credits -= cost;
    selectedTower.totalInvested += cost;
    selectedTower.level = selectedTower.level === 1 ? 2 : 3;
    selectedTower.upgradedAt = runtime.simTime;
    const socket = BUILD_SOCKETS.find((item) => item.id === selectedTower.socketId);
    if (socket) {
      runtime.effects.push({
        id: makeId("upgrade"),
        kind: "upgrade",
        position: { x: socket.x, y: socket.y - 42 },
        color: definition.color,
        createdAt: runtime.simTime,
        duration: 0.9,
        size: 42,
        text: `LEVEL ${selectedTower.level}`,
      });
    }
    playUiClick();
    addLog(`${definition.name} upgraded to Level ${selectedTower.level}.`);
    sync();
  };

  const handleSell = () => {
    if (!selectedTower) {
      return;
    }
    const refund = Math.floor(selectedTower.totalInvested * 0.5);
    const socket = BUILD_SOCKETS.find((item) => item.id === selectedTower.socketId);
    runtime.credits += refund;
    if (socket) {
      runtime.effects.push({
        id: makeId("sell"),
        kind: "sell",
        position: socket,
        color: TOWER_TYPES[selectedTower.type].color,
        createdAt: runtime.simTime,
        duration: 0.62,
        size: 28,
        text: `+${refund}`,
      });
    }
    runtime.towers = runtime.towers.filter((tower) => tower.id !== selectedTower.id);
    playUiClick();
    addLog(`${TOWER_TYPES[selectedTower.type].name} sold for ${refund}.`);
    setSelectedTowerId(null);
    sync();
  };

  const handleActivateShield = () => {
    if (runtime.credits < SHIELD_COST || shieldCooldown > 0 || shieldActive) {
      return;
    }
    runtime.credits -= SHIELD_COST;
    runtime.shieldUntil = runtime.simTime + SHIELD_DURATION;
    runtime.shieldCooldownUntil = runtime.simTime + SHIELD_COOLDOWN;
    runtime.shieldBurstUntil = runtime.simTime + 0.95;
    runtime.effects.push({
      id: makeId("shield"),
      kind: "shield",
      position: PATH_POINTS[PATH_POINTS.length - 1],
      color: "#35d9d1",
      createdAt: runtime.simTime,
      duration: 0.95,
      size: 78,
      text: "WOTS+ SHIELD ACTIVE",
    });
    playShieldActivate();
    showBanner("WOTS+ Shield activated");
    addLog("Vault shield activated.");
    sync();
  };

  const handleTaskAnswer = (index: number) => {
    if (taskResult !== null) {
      return;
    }
    const task = activeTask;
    const correct = index === task.correctIndex;
    setTaskResult(correct ? "correct" : "wrong");
    if (correct) {
      runtime.credits += task.reward;
      runtime.score += task.reward * 5;
      runtime.stats.creditsEarned += task.reward;
      runtime.stats.tasksVerified += 1;
      runtime.effects.push({
        id: makeId("task-credit"),
        kind: "credit",
        position: { x: 500, y: 78 },
        color: "#75910f",
        createdAt: runtime.simTime,
        duration: 1,
        size: 12,
        text: `+${task.reward}`,
      });
      addLog(`Useful Work Verified +${task.reward}.`);
    } else {
      addLog("Suboptimal Result. No useful work bonus.");
    }
    sync();
  };

  const handleTaskContinue = () => {
    setTaskResult(null);
    setGamePhase("playing");
  };

  const handleToggleSpeed = () => {
    const nextSpeed = speed === 1 ? 2 : 1;
    speedRef.current = nextSpeed;
    setSpeed(nextSpeed);
  };

  const handlePause = () => {
    if (phase === "playing") {
      setGamePhase("paused");
    }
  };

  const handleResume = () => setGamePhase("playing");

  const handleRestart = () => {
    runtimeRef.current = createInitialRuntime();
    lastFrameRef.current = null;
    speedRef.current = 1;
    setSpeed(1);
    setSelectedBuild(null);
    setSelectedTowerId(null);
    setTaskResult(null);
    usedTaskIdsRef.current.clear();
    setActiveTaskId(USEFUL_WORK_TASKS[0].id);
    setLogEntries(["00:00 Vault interlock initialized.", "00:00 Build compute nodes and start Wave 1."]);
    setGamePhase("playing");
    showBanner("Defense grid ready");
    sync();
  };

  return (
    <main className={`gameplay-screen ${stageShake ? "stage-shake" : ""} ${wavePulse ? "wave-pulse" : ""} ${vaultLow ? "vault-critical" : ""}`}>
      <div className="gameplay-ambient" aria-hidden="true" />
      <Hud
        wave={runtime.currentWave}
        totalWaves={WAVES.length}
        credits={runtime.credits}
        health={runtime.vaultHealth}
        score={runtime.score}
        comboCount={comboActive ? runtime.comboCount : 0}
        comboProgress={comboProgress}
        efficiency={networkEfficiency}
        onPause={handlePause}
        onReturnToMenu={onReturnToMenu}
      />

      <div className="gameplay-layout">
        <BuildPanel
          credits={runtime.credits}
          selectedType={selectedBuild}
          onSelect={(type) => {
            setSelectedBuild(type);
            setSelectedTowerId(null);
          }}
        />
        <Battlefield
          enemies={runtime.enemies}
          towers={runtime.towers}
          projectiles={runtime.projectiles}
          effects={runtime.effects}
          simTime={runtime.simTime}
          selectedBuild={selectedBuild}
          selectedTowerId={selectedTowerId}
          shieldActive={shieldActive}
          vaultHit={runtime.vaultHitUntil > runtime.simTime}
          portalActive={runtime.waveActive}
          portalPulse={runtime.portalPulseUntil > runtime.simTime}
          shieldBurst={runtime.shieldBurstUntil > runtime.simTime}
          onSocketClick={handleSocketClick}
          onTowerClick={(towerId) => {
            setSelectedTowerId(towerId);
            setSelectedBuild(null);
          }}
        />
        <InfoPanel
          currentWave={runtime.currentWave}
          waveActive={runtime.waveActive}
          enemyCount={runtime.enemies.length + runtime.spawnQueue.length}
          selectedTower={selectedTower}
          selectedStats={selectedStats}
          towers={runtime.towers}
          credits={runtime.credits}
          shieldActive={shieldActive}
          shieldCooldown={shieldCooldown}
          speed={speed}
          onStartWave={handleStartWave}
          onActivateShield={handleActivateShield}
          onToggleSpeed={handleToggleSpeed}
          onUpgrade={handleUpgrade}
          onSell={handleSell}
          onDeselect={() => setSelectedTowerId(null)}
        />
      </div>

      <div className="simulation-log">
        <div>
          <span>Battle Log</span>
          <strong>
            <small>{logEntries[0]?.slice(0, 5)}</small>
            {logEntries[0]?.slice(6) ?? logEntries[0]}
          </strong>
        </div>
        <div className="log-history">
          {logEntries.slice(1).map((entry, index) => (
            <span data-time={entry.slice(0, 5)} key={`${entry}-${index}`}>{entry.slice(6)}</span>
          ))}
        </div>
      </div>

      <footer className="game-footer">Created by BossWhatsNew</footer>
      {banner && (
        <div className={`wave-banner ${runtime.waveActive ? "is-wave-active" : ""}`}>
          <span>{bannerEyebrow}</span>
          <strong>{banner}</strong>
          {currentWaveDefinition && <small>{currentWaveDefinition.label}</small>}
        </div>
      )}

      {phase === "paused" && (
        <div className="game-modal-layer">
          <section className="game-modal pause-modal" aria-modal="true" role="dialog">
            <span className="modal-eyebrow">Simulation Paused</span>
            <h2>Defense Grid on Hold</h2>
            <p>Review the network, then resume when you are ready.</p>
            <div className="result-actions">
              <button className="primary-game-button" type="button" onClick={handleResume}>Resume</button>
              <button type="button" onClick={handleRestart}>Restart</button>
              <button type="button" onClick={onReturnToMenu}>Return to Menu</button>
            </div>
          </section>
        </div>
      )}

      {phase === "useful-work" && (
        <UsefulWorkModal
          task={activeTask}
          result={taskResult}
          onAnswer={handleTaskAnswer}
          onContinue={handleTaskContinue}
        />
      )}

      {(phase === "victory" || phase === "game-over") && (
        <ResultScreen
          runId={runtime.runId}
          victory={phase === "victory"}
          score={runtime.score}
          credits={runtime.credits}
          wave={runtime.currentWave}
          stats={runtime.stats}
          onRestart={handleRestart}
          onReturnToMenu={onReturnToMenu}
        />
      )}
    </main>
  );
}

export default Gameplay;
