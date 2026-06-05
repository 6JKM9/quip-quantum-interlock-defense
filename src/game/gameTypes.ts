export type Point = {
  x: number;
  y: number;
};

export type TowerType = "cpu" | "gpu" | "qpu" | "validator" | "canary";

export type EnemyType =
  | "hashGrinder"
  | "entropySwarm"
  | "quantumRaider"
  | "rewindPhantom"
  | "bridgeExploit"
  | "overclockedRaider"
  | "armoredGrinder"
  | "chargedPhantom"
  | "rewindCaptain"
  | "bridgeCore"
  | "qDayHerald"
  | "qDayBreaker";

export type ProjectileKind = "orb" | "bolt" | "beam" | "pulse" | "radar" | "impact";

export type VisualEffectKind =
  | "hit"
  | "defeat"
  | "credit"
  | "vault-damage"
  | "placement"
  | "upgrade"
  | "sell"
  | "shield"
  | "wave"
  | "boss";

export type GamePhase = "playing" | "paused" | "useful-work" | "victory" | "game-over";

export type TowerDefinition = {
  type: TowerType;
  name: string;
  shortName: string;
  role: string;
  cost: number;
  damage: number;
  range: number;
  fireRate: number;
  projectile: ProjectileKind;
  color: string;
  icon: string;
};

export type EnemyDefinition = {
  type: EnemyType;
  name: string;
  hp: number;
  speed: number;
  reward: number;
  vaultDamage: number;
  score: number;
  className: string;
  boss?: boolean;
  stealth?: boolean;
  armored?: boolean;
};

export type TowerInstance = {
  id: string;
  type: TowerType;
  socketId: number;
  level: 1 | 2 | 3;
  totalInvested: number;
  lastShotAt: number;
  attackFlashUntil: number;
  placedAt: number;
  upgradedAt: number;
};

export type EnemyInstance = {
  id: string;
  type: EnemyType;
  hp: number;
  maxHp: number;
  pathDistance: number;
  hitUntil: number;
};

export type Projectile = {
  id: string;
  kind: ProjectileKind;
  color: string;
  from: Point;
  to: Point;
  createdAt: number;
  duration: number;
  size: number;
};

export type VisualEffect = {
  id: string;
  kind: VisualEffectKind;
  position: Point;
  color: string;
  createdAt: number;
  duration: number;
  size: number;
  text?: string;
};

export type WaveDefinition = {
  wave: number;
  label: string;
  spawnInterval: number;
  enemies: EnemyType[];
};

export type UsefulWorkTask = {
  id: string;
  title: string;
  question: string;
  choices: string[];
  correctIndex: number;
  reward: number;
  explanation: string;
};

export type GameStats = {
  creditsEarned: number;
  enemiesDefeated: number;
  tasksVerified: number;
  wavesCleared: number;
};

export type RuntimeState = {
  runId: string;
  credits: number;
  vaultHealth: number;
  score: number;
  currentWave: number;
  waveActive: boolean;
  enemies: EnemyInstance[];
  towers: TowerInstance[];
  projectiles: Projectile[];
  effects: VisualEffect[];
  spawnQueue: EnemyType[];
  nextSpawnAt: number;
  simTime: number;
  shieldUntil: number;
  shieldCooldownUntil: number;
  vaultHitUntil: number;
  portalPulseUntil: number;
  stageShakeUntil: number;
  wavePulseUntil: number;
  shieldBurstUntil: number;
  comboCount: number;
  comboUntil: number;
  stats: GameStats;
};

export type TowerStats = {
  damage: number;
  range: number;
  fireRate: number;
  boosted: boolean;
};
