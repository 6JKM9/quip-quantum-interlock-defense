import {
  BATTLEFIELD_HEIGHT,
  BATTLEFIELD_WIDTH,
  BUILD_SOCKETS,
  ENEMY_TYPES,
  PATH_POINTS,
  TOWER_TYPES,
} from "../gameData";
import { ASSETS, hideBrokenImage } from "../gameAssets";
import { calculateTowerStats, getPositionOnPath } from "../gameMath";
import type {
  EnemyInstance,
  EnemyType,
  Point,
  Projectile,
  TowerInstance,
  TowerType,
  VisualEffect,
} from "../gameTypes";

type BattlefieldProps = {
  enemies: EnemyInstance[];
  towers: TowerInstance[];
  projectiles: Projectile[];
  effects: VisualEffect[];
  simTime: number;
  selectedBuild: TowerType | null;
  selectedTowerId: string | null;
  shieldActive: boolean;
  vaultHit: boolean;
  portalActive: boolean;
  portalPulse: boolean;
  shieldBurst: boolean;
  onSocketClick: (socketId: number) => void;
  onTowerClick: (towerId: string) => void;
};

const pathD = PATH_POINTS.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
const tilePositions = [
  { x: 10, y: 52, size: 300, opacity: 0.88 },
  { x: 245, y: 25, size: 340, opacity: 0.92 },
  { x: 515, y: 60, size: 320, opacity: 0.9 },
  { x: 700, y: 245, size: 300, opacity: 0.86 },
  { x: 290, y: 275, size: 330, opacity: 0.84 },
];
const environmentPylons = [
  { x: 138, y: 164, color: "#35d9d1" },
  { x: 402, y: 122, color: "#d8c7ff" },
  { x: 625, y: 212, color: "#b8f13e" },
  { x: 752, y: 392, color: "#35d9d1" },
  { x: 360, y: 472, color: "#e2bd35" },
];
const floorIndicators = [
  { x: 150, y: 408 },
  { x: 325, y: 265 },
  { x: 520, y: 384 },
  { x: 710, y: 228 },
  { x: 880, y: 405 },
];
const ambientMotes = [
  { x: 116, y: 138, color: "#35d9d1", delay: -0.4 },
  { x: 258, y: 520, color: "#b8f13e", delay: -1.3 },
  { x: 468, y: 96, color: "#d8c7ff", delay: -2.1 },
  { x: 622, y: 498, color: "#35d9d1", delay: -0.9 },
  { x: 794, y: 184, color: "#e2bd35", delay: -2.8 },
  { x: 914, y: 468, color: "#35d9d1", delay: -1.8 },
];
const vaultPosition = PATH_POINTS[PATH_POINTS.length - 1];
const towerSpriteSizes: Record<TowerType, number> = {
  cpu: 96,
  gpu: 96,
  qpu: 108,
  validator: 108,
  canary: 102,
};
const enemySpriteSizes: Record<EnemyType, number> = {
  hashGrinder: 54,
  entropySwarm: 58,
  quantumRaider: 66,
  rewindPhantom: 72,
  bridgeExploit: 78,
  overclockedRaider: 118,
  armoredGrinder: 64,
  chargedPhantom: 82,
  rewindCaptain: 104,
  bridgeCore: 108,
  qDayHerald: 126,
  qDayBreaker: 140,
};

function towerGlyph(type: TowerType): string {
  return TOWER_TYPES[type].icon;
}

function projectilePosition(projectile: Projectile, simTime: number): Point {
  const progress = Math.max(0, Math.min(1, (simTime - projectile.createdAt) / projectile.duration));
  return {
    x: projectile.from.x + (projectile.to.x - projectile.from.x) * progress,
    y: projectile.from.y + (projectile.to.y - projectile.from.y) * progress,
  };
}

function isValidPoint(point: Point): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function enemyTilt(enemy: EnemyInstance): number {
  const current = getPositionOnPath(PATH_POINTS, enemy.pathDistance);
  const next = getPositionOnPath(PATH_POINTS, enemy.pathDistance + 12);
  const dx = next.x - current.x;
  return Math.max(-8, Math.min(8, dx * 0.08));
}

function depthScale(y: number): number {
  return 0.94 + Math.max(0, Math.min(1, y / BATTLEFIELD_HEIGHT)) * 0.12;
}

function enemyLaneOffset(enemy: EnemyInstance): Point {
  if (enemy.pathDistance > 125) {
    return { x: 0, y: 0 };
  }

  const seed = enemy.id.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
  const lane = (seed % 3) - 1;
  return {
    x: Math.max(0, 1 - enemy.pathDistance / 125) * lane * 10,
    y: Math.max(0, 1 - enemy.pathDistance / 125) * lane * -8,
  };
}

function enemyTag(type: EnemyType): string {
  const definition = ENEMY_TYPES[type];
  if (definition.boss) {
    return "BOSS";
  }
  if (definition.armored) {
    return "ARMOR";
  }
  if (definition.stealth) {
    return "STEALTH";
  }
  return definition.name.split(" ")[0].toUpperCase();
}

function Battlefield({
  enemies,
  towers,
  projectiles,
  effects,
  simTime,
  selectedBuild,
  selectedTowerId,
  shieldActive,
  vaultHit,
  portalActive,
  portalPulse,
  shieldBurst,
  onSocketClick,
  onTowerClick,
}: BattlefieldProps) {
  const occupiedSockets = new Map(towers.map((tower) => [tower.socketId, tower]));
  const towersByDepth = [...towers].sort((a, b) => {
    const aSocket = BUILD_SOCKETS.find((socket) => socket.id === a.socketId);
    const bSocket = BUILD_SOCKETS.find((socket) => socket.id === b.socketId);
    return (aSocket?.y ?? 0) - (bSocket?.y ?? 0);
  });
  const enemiesByDepth = enemies
    .map((enemy) => ({ enemy, position: getPositionOnPath(PATH_POINTS, enemy.pathDistance) }))
    .filter(({ position }) => isValidPoint(position))
    .sort((a, b) => a.position.y - b.position.y);
  const bossEnemy = enemies.find((enemy) => ENEMY_TYPES[enemy.type].boss);
  const bossDefinition = bossEnemy ? ENEMY_TYPES[bossEnemy.type] : null;
  const bossHealthPercent = bossEnemy ? Math.max(0, Math.min(100, (bossEnemy.hp / bossEnemy.maxHp) * 100)) : 0;

  return (
    <section className="battlefield-shell">
      <div className="battlefield-header">
        <div>
          <span>Live Quantum Network</span>
          <strong>Network Vault Defense Grid</strong>
        </div>
        <div className="network-status"><i /> Interlock online</div>
      </div>
      <div className="battlefield-stage">
        <svg
          className="battlefield-svg"
          viewBox={`0 0 ${BATTLEFIELD_WIDTH} ${BATTLEFIELD_HEIGHT}`}
          role="img"
          aria-label="Tower defense battlefield"
        >
          <defs>
            <linearGradient id="pathGradient" x1="0" x2="1">
              <stop offset="0%" stopColor="#a8f4ef" />
              <stop offset="48%" stopColor="#b8f13e" />
              <stop offset="100%" stopColor="#d8c7ff" />
            </linearGradient>
            <radialGradient id="vaultGradient">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="66%" stopColor="#dffbf8" />
              <stop offset="100%" stopColor="#8defe8" />
            </radialGradient>
            <radialGradient id="spriteFade">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="58%" stopColor="#ffffff" />
              <stop offset="84%" stopColor="#666666" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
            <mask id="spriteMask" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox">
              <rect x="0" y="0" width="1" height="1" fill="url(#spriteFade)" />
            </mask>
            <clipPath id="tileClip" clipPathUnits="objectBoundingBox">
              <polygon points="0.5,0.02 0.98,0.5 0.5,0.98 0.02,0.5" />
            </clipPath>
            <filter id="softGlow">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {bossEnemy && bossDefinition && (
            <g className="boss-health-panel">
              <rect x="315" y="18" width="370" height="42" rx="16" />
              <text x="500" y="35">{bossDefinition.name}</text>
              <rect className="boss-health-back" x="350" y="43" width="300" height="7" rx="3.5" />
              <rect className="boss-health-fill" x="350" y="43" width={300 * (bossHealthPercent / 100)} height="7" rx="3.5" />
            </g>
          )}

          <g className="battle-grid-lines">
            {Array.from({ length: 20 }, (_, index) => (
              <line key={`v-${index}`} x1={index * 50} y1="0" x2={index * 50} y2={BATTLEFIELD_HEIGHT} />
            ))}
            {Array.from({ length: 12 }, (_, index) => (
              <line key={`h-${index}`} x1="0" y1={index * 50} x2={BATTLEFIELD_WIDTH} y2={index * 50} />
            ))}
          </g>

          <g className="isometric-tile-field">
            {tilePositions.map((tile, index) => (
              <g key={`${tile.x}-${tile.y}`} className="battlefield-tile-cluster">
                <ellipse
                  className="battlefield-tile-depth-shadow"
                  cx={tile.x + tile.size / 2}
                  cy={tile.y + tile.size * 0.83}
                  rx={tile.size * 0.39}
                  ry={tile.size * 0.12}
                />
                <image
                  className="battlefield-tile-sprite"
                  href={ASSETS.battlefieldTile}
                  x={tile.x}
                  y={tile.y}
                  width={tile.size}
                  height={tile.size}
                  opacity={tile.opacity}
                  clipPath="url(#tileClip)"
                  onError={hideBrokenImage}
                  style={{ animationDelay: `${index * -1.7}s` }}
                />
              </g>
            ))}
          </g>

          <g className="environment-details" aria-hidden="true">
            <path className="data-conduit" d="M 112 245 C 235 130, 380 140, 500 300 S 740 455, 906 338" />
            <path className="data-conduit alt" d="M 250 420 C 350 375, 448 372, 580 438 S 755 496, 855 460" />
            {environmentPylons.map((pylon, index) => (
              <g className="tech-pylon" key={`${pylon.x}-${pylon.y}`} style={{ "--pylon-color": pylon.color } as React.CSSProperties}>
                <line x1={pylon.x} y1={pylon.y + 20} x2={pylon.x} y2={pylon.y - 8} />
                <rect x={pylon.x - 8} y={pylon.y + 8} width="16" height="10" rx="3" />
                <circle cx={pylon.x} cy={pylon.y - 12} r="5" style={{ animationDelay: `${index * -0.35}s` }} />
              </g>
            ))}
            {floorIndicators.map((indicator, index) => (
              <g className="floor-indicator" key={`${indicator.x}-${indicator.y}`} style={{ animationDelay: `${index * -0.5}s` }}>
                <line x1={indicator.x - 15} y1={indicator.y} x2={indicator.x + 15} y2={indicator.y} />
                <line x1={indicator.x} y1={indicator.y - 9} x2={indicator.x} y2={indicator.y + 9} />
              </g>
            ))}
            {ambientMotes.map((mote) => (
              <circle
                className="ambient-mote"
                key={`${mote.x}-${mote.y}`}
                cx={mote.x}
                cy={mote.y}
                r="2.2"
                style={{ "--mote-color": mote.color, animationDelay: `${mote.delay}s` } as React.CSSProperties}
              />
            ))}
          </g>

          <path className="path-underlay" d={pathD} />
          <path className="path-rail-shadow" d={pathD} />
          <path className="path-main" d={pathD} />
          <path className="path-flow" d={pathD} />
          <g className="path-energy-particles" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <circle className="path-energy-particle" key={index} r={index % 3 === 0 ? 3.2 : 2.2}>
                <animateMotion
                  path={pathD}
                  dur={`${4.8 + (index % 3) * 0.8}s`}
                  begin={`${index * -0.9}s`}
                  repeatCount="indefinite"
                />
              </circle>
            ))}
          </g>
          {PATH_POINTS.filter(
            (point) => point.x >= 0 && point.x <= BATTLEFIELD_WIDTH && point.y >= 0 && point.y <= BATTLEFIELD_HEIGHT,
          ).map((point, index) => (
            <g className="path-node" key={`${point.x}-${point.y}`}>
              <circle cx={point.x} cy={point.y} r="13" />
              <circle cx={point.x} cy={point.y} r="4" style={{ animationDelay: `${index * 0.2}s` }} />
              <image
                className="path-node-sprite"
                href={ASSETS.pathNode}
                x={point.x - 26}
                y={point.y - 26}
                width="52"
                height="52"
                mask="url(#spriteMask)"
                onError={hideBrokenImage}
                style={{ animationDelay: `${index * -0.18}s` }}
              />
            </g>
          ))}

          <g
            className={`entry-gate ${portalActive ? "is-active" : ""} ${portalPulse ? "is-surging" : ""}`}
            transform="translate(30 0)"
          >
            <ellipse className="sprite-ground-shadow" cx="35" cy="348" rx="48" ry="14" />
            <circle className="portal-ring portal-ring-outer" cx="28" cy="330" r="38" />
            <circle className="portal-ring portal-ring-inner" cx="28" cy="330" r="28" />
            <circle className="portal-mist" cx="28" cy="330" r="46" />
            <circle cx="28" cy="330" r="25" />
            <circle cx="28" cy="330" r="12" />
            <image
              className="entry-portal-sprite"
              href={ASSETS.entryPortal}
              x="-12"
              y="274"
              width="112"
              height="112"
              mask="url(#spriteMask)"
              onError={hideBrokenImage}
            />
            <text x="28" y="374">THREAT ENTRY</text>
          </g>

          {BUILD_SOCKETS.map((socket) => {
            if (occupiedSockets.has(socket.id)) {
              return null;
            }
            return (
              <g
                className={`build-socket ${selectedBuild ? "can-build" : ""}`}
                key={socket.id}
                onClick={() => onSocketClick(socket.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSocketClick(socket.id);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <circle className="socket-ring" cx={socket.x} cy={socket.y} r="29" />
                <circle className="socket-center" cx={socket.x} cy={socket.y} r="12" />
                <path d={`M ${socket.x - 7} ${socket.y} H ${socket.x + 7} M ${socket.x} ${socket.y - 7} V ${socket.y + 7}`} />
                {selectedBuild && (
                  <image
                    className="ghost-tower-preview"
                    href={ASSETS.towers[selectedBuild]}
                    x={socket.x - towerSpriteSizes[selectedBuild] / 2}
                    y={socket.y - towerSpriteSizes[selectedBuild] * 0.72}
                    width={towerSpriteSizes[selectedBuild]}
                    height={towerSpriteSizes[selectedBuild]}
                    mask="url(#spriteMask)"
                    focusable="false"
                    onError={hideBrokenImage}
                  />
                )}
              </g>
            );
          })}

          {towersByDepth.map((tower) => {
            const socket = BUILD_SOCKETS.find((item) => item.id === tower.socketId);
            if (!socket) {
              return null;
            }
            const definition = TOWER_TYPES[tower.type];
            const stats = calculateTowerStats(tower, towers);
            const selected = tower.id === selectedTowerId;
            const spriteSize = towerSpriteSizes[tower.type];
            return (
              <g
                className={`tower tower-${tower.type} tower-level-${tower.level} ${selected ? "is-selected" : ""} ${
                  tower.attackFlashUntil > simTime ? "is-attacking" : ""
                } ${simTime - tower.placedAt < 0.65 ? "is-placing" : ""} ${simTime - tower.upgradedAt < 0.7 ? "is-upgraded" : ""}`}
                key={tower.id}
                onClick={() => onTowerClick(tower.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onTowerClick(tower.id);
                  }
                }}
                role="button"
                tabIndex={0}
                style={{ "--tower-color": definition.color } as React.CSSProperties}
              >
                {selected && <circle className="tower-range" cx={socket.x} cy={socket.y} r={stats.range} />}
                {selected && <circle className="tower-selection-ring" cx={socket.x} cy={socket.y} r="39" />}
                <circle className="tower-focus-ring" cx={socket.x} cy={socket.y} r="34" />
                {tower.type === "validator" && <circle className="validator-aura" cx={socket.x} cy={socket.y} r="72" />}
                {tower.type === "canary" && <circle className="canary-aura" cx={socket.x} cy={socket.y} r="58" />}
                {tower.level >= 2 && <circle className="tower-orbit tower-orbit-one" cx={socket.x} cy={socket.y} r="40" />}
                {tower.level >= 3 && <circle className="tower-orbit tower-orbit-two" cx={socket.x} cy={socket.y} r="49" />}
                {tower.attackFlashUntil > simTime && (
                  <circle
                    className="tower-attack-ring"
                    cx={socket.x}
                    cy={socket.y}
                    r="36"
                    style={{ "--tower-color": definition.color } as React.CSSProperties}
                  />
                )}
                <ellipse className="sprite-ground-shadow tower-shadow" cx={socket.x} cy={socket.y + 18} rx="30" ry="10" />
                <circle className="tower-platform" cx={socket.x} cy={socket.y} r="31" />
                <circle className="tower-core" cx={socket.x} cy={socket.y} r="21" style={{ "--tower-color": definition.color } as React.CSSProperties} />
                <text className="tower-glyph" x={socket.x} y={socket.y + 6}>{towerGlyph(tower.type)}</text>
                <image
                  className="tower-sprite"
                  href={ASSETS.towers[tower.type]}
                  x={socket.x - spriteSize / 2}
                  y={socket.y - spriteSize * 0.72}
                  width={spriteSize}
                  height={spriteSize}
                  mask="url(#spriteMask)"
                  focusable="false"
                  onError={hideBrokenImage}
                  style={{ "--tower-color": definition.color } as React.CSSProperties}
                />
                <g className="tower-level-dots">
                  {Array.from({ length: tower.level }, (_, index) => (
                    <circle key={index} cx={socket.x - 9 + index * 9} cy={socket.y + 37} r="2.5" />
                  ))}
                </g>
              </g>
            );
          })}

          {enemiesByDepth.map(({ enemy, position }) => {
            const definition = ENEMY_TYPES[enemy.type];
            const offset = enemyLaneOffset(enemy);
            const displayPosition = { x: position.x + offset.x, y: position.y + offset.y };
            const spriteSize = enemySpriteSizes[enemy.type];
            const healthPercent = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
            const healthClass = healthPercent > 60 ? "hp-high" : healthPercent > 30 ? "hp-mid" : "hp-low";
            const bossPhase = healthPercent > 60 ? "boss-phase-one" : healthPercent > 30 ? "boss-phase-two" : "boss-phase-three";
            const stealthOpacity = definition.stealth
              ? 0.62 + ((Math.sin(simTime * 2.2 + enemy.pathDistance * 0.02) + 1) / 2) * 0.38
              : 1;
            return (
              <g
                className={`enemy ${definition.className} ${healthClass} ${definition.boss ? `is-boss ${bossPhase}` : ""} ${
                  enemy.hitUntil > simTime ? "is-hit" : ""
                }`}
                key={enemy.id}
                transform={`translate(${displayPosition.x} ${displayPosition.y}) rotate(${enemyTilt(enemy)}) scale(${depthScale(position.y)})`}
                style={{ opacity: stealthOpacity }}
              >
                <ellipse className="sprite-ground-shadow enemy-shadow" cx="0" cy={definition.boss ? 21 : 13} rx={definition.boss ? 28 : 17} ry={definition.boss ? 9 : 6} />
                <rect className="enemy-health-back" x="-22" y={definition.boss ? -42 : -30} width="44" height="5" rx="2.5" />
                <rect className="enemy-health-fill" x="-22" y={definition.boss ? -42 : -30} width={44 * (healthPercent / 100)} height="5" rx="2.5" />
                {(definition.boss || (enemy.pathDistance < 135 && displayPosition.x > 28)) && (
                  <text className="enemy-type-tag" y={definition.boss ? -50 : -38}>{enemyTag(enemy.type)}</text>
                )}
                <circle className="enemy-aura" r={definition.boss ? 29 : 20} />
                <path className="enemy-body" d="M -14 -10 L 0 -18 L 14 -10 L 14 10 L 0 18 L -14 10 Z" />
                <circle className="enemy-core" r={definition.boss ? 8 : 5} />
                {definition.armored && <path className="enemy-armor" d="M -12 -12 L 0 -20 L 12 -12 M -12 12 L 0 20 L 12 12" />}
                <image
                  className="enemy-sprite"
                  href={ASSETS.enemies[enemy.type]}
                  x={-spriteSize / 2}
                  y={-spriteSize * 0.63}
                  width={spriteSize}
                  height={spriteSize}
                  mask="url(#spriteMask)"
                  onError={hideBrokenImage}
                />
              </g>
            );
          })}

          {projectiles.map((projectile) => {
            if (projectile.kind === "beam") {
              return (
                <line
                  key={projectile.id}
                  className="projectile-beam"
                  x1={projectile.from.x}
                  y1={projectile.from.y}
                  x2={projectile.to.x}
                  y2={projectile.to.y}
                  stroke={projectile.color}
                />
              );
            }
            if (projectile.kind === "radar" || projectile.kind === "pulse" || projectile.kind === "impact") {
              const progress = Math.max(0, Math.min(1, (simTime - projectile.createdAt) / projectile.duration));
              return (
                <circle
                  key={projectile.id}
                  className={`projectile-wave projectile-${projectile.kind}`}
                  cx={projectile.to.x}
                  cy={projectile.to.y}
                  r={projectile.size * (0.4 + progress)}
                  stroke={projectile.color}
                />
              );
            }
            const position = projectilePosition(projectile, simTime);
            if (!isValidPoint(position)) {
              return null;
            }
            return (
              <g key={projectile.id} className={`projectile-moving projectile-${projectile.kind}`}>
                <line
                  className="projectile-trail"
                  x1={projectile.from.x}
                  y1={projectile.from.y}
                  x2={position.x}
                  y2={position.y}
                  stroke={projectile.color}
                />
                <circle
                  className="projectile-dot"
                  cx={position.x}
                  cy={position.y}
                  r={projectile.size}
                  fill={projectile.color}
                />
              </g>
            );
          })}

          {effects.map((effect) => {
            if (effect.kind === "credit" || effect.kind === "vault-damage") {
              return (
                <text
                  key={effect.id}
                  className={`battle-effect-text effect-${effect.kind}`}
                  x={effect.position.x}
                  y={effect.position.y}
                  fill={effect.color}
                >
                  {effect.text}
                </text>
              );
            }

            return (
              <g
                key={effect.id}
                className={`battle-effect effect-${effect.kind}`}
                transform={`translate(${effect.position.x} ${effect.position.y})`}
                style={{ "--effect-color": effect.color } as React.CSSProperties}
              >
                <circle className="effect-ring" r={effect.size} />
                {Array.from({ length: effect.kind === "defeat" ? 8 : 5 }, (_, index) => {
                  const angle = (Math.PI * 2 * index) / (effect.kind === "defeat" ? 8 : 5);
                  const radius = effect.size * (effect.kind === "placement" ? 0.9 : 0.68);
                  return (
                    <circle
                      className="effect-spark"
                      key={index}
                      cx={Math.cos(angle) * radius}
                      cy={Math.sin(angle) * radius}
                      r={effect.kind === "defeat" ? 2.4 : 1.8}
                      style={{ animationDelay: `${index * 18}ms` }}
                    />
                  );
                })}
                {effect.text && (
                  <text className={`battle-effect-text effect-${effect.kind}`} y={-effect.size - 10} fill={effect.color}>
                    {effect.text}
                  </text>
                )}
              </g>
            );
          })}

          <g className={`vault ${shieldActive ? "shield-active" : ""} ${vaultHit ? "is-hit" : ""}`}>
            <ellipse className="sprite-ground-shadow vault-shadow" cx={vaultPosition.x} cy={vaultPosition.y + 42} rx="62" ry="18" />
            <circle className="vault-orbit" cx={vaultPosition.x} cy={vaultPosition.y} r="66" />
            {shieldBurst && <circle className="shield-burst-ring" cx={vaultPosition.x} cy={vaultPosition.y} r="92" />}
            {shieldActive && <circle className="vault-shield" cx={vaultPosition.x} cy={vaultPosition.y} r="78" />}
            <circle className="vault-outer" cx={vaultPosition.x} cy={vaultPosition.y} r="55" />
            <circle className="vault-inner" cx={vaultPosition.x} cy={vaultPosition.y} r="40" />
            <image
              className="vault-sprite"
              href={ASSETS.networkVault}
              x={vaultPosition.x - 88}
              y={vaultPosition.y - 109}
              width="176"
              height="176"
              mask="url(#spriteMask)"
              onError={hideBrokenImage}
            />
            {shieldActive && (
              <image
                className="shield-dome-sprite"
                href={ASSETS.shieldDome}
                x={vaultPosition.x - 101}
                y={vaultPosition.y - 124}
                width="202"
                height="202"
                mask="url(#spriteMask)"
                onError={hideBrokenImage}
              />
            )}
            <image href="/quip-logo.png" x={vaultPosition.x - 24} y={vaultPosition.y - 24} width="48" height="48" />
            <text x={vaultPosition.x} y={vaultPosition.y + 82}>NETWORK VAULT</text>
          </g>
        </svg>
      </div>
    </section>
  );
}

export default Battlefield;
