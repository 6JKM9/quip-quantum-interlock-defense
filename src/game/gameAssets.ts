import type { EnemyType, TowerType } from "./gameTypes";

export const ASSETS = {
  battlefieldTile: "/assets/battlefield-tile.png",
  pathNode: "/assets/path-node.png",
  entryPortal: "/assets/entry-portal.png",
  networkVault: "/assets/network-vault.png",
  shieldDome: "/assets/shield-dome.png",
  towers: {
    cpu: "/assets/cpu-node.png",
    gpu: "/assets/gpu-node.png",
    qpu: "/assets/qpu-node.png",
    validator: "/assets/validator-node.png",
    canary: "/assets/canary-node.png",
  } satisfies Record<TowerType, string>,
  enemies: {
    hashGrinder: "/assets/hash-grinder.png",
    entropySwarm: "/assets/entropy-swarm.png",
    quantumRaider: "/assets/quantum-raider.png",
    rewindPhantom: "/assets/rewind-phantom.png",
    bridgeExploit: "/assets/bridge-exploit.png",
    overclockedRaider: "/assets/quantum-raider.png",
    armoredGrinder: "/assets/hash-grinder.png",
    chargedPhantom: "/assets/rewind-phantom.png",
    rewindCaptain: "/assets/rewind-phantom.png",
    bridgeCore: "/assets/bridge-exploit.png",
    qDayHerald: "/assets/qday-breaker.png",
    qDayBreaker: "/assets/qday-breaker.png",
  } satisfies Record<EnemyType, string>,
} as const;

export function hideBrokenImage(event: React.SyntheticEvent<HTMLImageElement | SVGImageElement>) {
  event.currentTarget.style.display = "none";
}
