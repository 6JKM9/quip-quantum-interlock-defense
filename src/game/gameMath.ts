import { BUILD_SOCKETS, ENEMY_TYPES, TOWER_TYPES } from "./gameData";
import type {
  EnemyInstance,
  Point,
  TowerInstance,
  TowerStats,
} from "./gameTypes";

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function getPathLength(points: Point[]): number {
  return points.slice(1).reduce((total, point, index) => {
    return total + distance(points[index], point);
  }, 0);
}

export function interpolatePath(points: Point[], progress: number): Point {
  const pathLength = getPathLength(points);
  return getPositionOnPath(points, pathLength * Math.max(0, Math.min(1, progress)));
}

export function getPositionOnPath(points: Point[], pathDistance: number): Point {
  let remaining = Math.max(0, pathDistance);

  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const segmentLength = distance(start, end);

    if (remaining <= segmentLength) {
      const ratio = segmentLength === 0 ? 0 : remaining / segmentLength;
      return {
        x: start.x + (end.x - start.x) * ratio,
        y: start.y + (end.y - start.y) * ratio,
      };
    }

    remaining -= segmentLength;
  }

  return points[points.length - 1];
}

export function enemyReachedEnd(pathDistance: number, pathLength: number): boolean {
  return pathDistance >= pathLength;
}

export function calculateTowerStats(tower: TowerInstance, towers: TowerInstance[]): TowerStats {
  const definition = TOWER_TYPES[tower.type];
  const socket = BUILD_SOCKETS.find((item) => item.id === tower.socketId);
  const levelDamageMultiplier = tower.level === 1 ? 1 : tower.level === 2 ? 1.35 : 1.6;
  const levelRangeMultiplier = tower.level === 1 ? 1 : tower.level === 2 ? 1.1 : 1.2;
  const boosted = Boolean(
    socket &&
      tower.type !== "validator" &&
      towers.some((candidate) => {
        if (candidate.type !== "validator" || candidate.id === tower.id) {
          return false;
        }
        const validatorSocket = BUILD_SOCKETS.find((item) => item.id === candidate.socketId);
        return validatorSocket ? distance(socket, validatorSocket) <= 145 : false;
      }),
  );

  return {
    damage: definition.damage * levelDamageMultiplier * (boosted ? 1.2 : 1),
    range: definition.range * levelRangeMultiplier,
    fireRate: definition.fireRate,
    boosted,
  };
}

export function findNearestEnemyInRange(
  towerPosition: Point,
  range: number,
  enemies: EnemyInstance[],
  enemyPositions: Map<string, Point>,
  canRevealStealth: boolean,
  stealthRevealed: Set<string>,
  simTime: number,
): EnemyInstance | undefined {
  let nearest: EnemyInstance | undefined;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const enemy of enemies) {
    const definition = ENEMY_TYPES[enemy.type];
    const position = enemyPositions.get(enemy.id);
    if (!position) {
      continue;
    }

    const fadeVisible = Math.sin(simTime * 2.2 + enemy.pathDistance * 0.02) > -0.15;
    if (definition.stealth && !canRevealStealth && !stealthRevealed.has(enemy.id) && !fadeVisible) {
      continue;
    }

    const targetDistance = distance(towerPosition, position);
    if (targetDistance <= range && targetDistance < nearestDistance) {
      nearest = enemy;
      nearestDistance = targetDistance;
    }
  }

  return nearest;
}
