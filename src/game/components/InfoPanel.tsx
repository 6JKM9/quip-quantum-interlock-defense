import { ENEMY_TYPES, TOWER_TYPES, WAVES } from "../gameData";
import { ASSETS, hideBrokenImage } from "../gameAssets";
import { calculateTowerStats } from "../gameMath";
import type { TowerInstance, TowerStats } from "../gameTypes";

type InfoPanelProps = {
  currentWave: number;
  waveActive: boolean;
  enemyCount: number;
  selectedTower: TowerInstance | null;
  selectedStats: TowerStats | null;
  towers: TowerInstance[];
  credits: number;
  shieldActive: boolean;
  shieldCooldown: number;
  speed: 1 | 2;
  onStartWave: () => void;
  onActivateShield: () => void;
  onToggleSpeed: () => void;
  onUpgrade: () => void;
  onSell: () => void;
  onDeselect: () => void;
};

function InfoPanel({
  currentWave,
  waveActive,
  enemyCount,
  selectedTower,
  selectedStats,
  towers,
  credits,
  shieldActive,
  shieldCooldown,
  speed,
  onStartWave,
  onActivateShield,
  onToggleSpeed,
  onUpgrade,
  onSell,
  onDeselect,
}: InfoPanelProps) {
  if (selectedTower && selectedStats) {
    const definition = TOWER_TYPES[selectedTower.type];
    const upgradeCost =
      selectedTower.level === 1
        ? Math.ceil(definition.cost * 0.7)
        : selectedTower.level === 2
          ? definition.cost
          : 0;
    const refund = Math.floor(selectedTower.totalInvested * 0.5);
    const nextLevel = selectedTower.level === 1 ? 2 : selectedTower.level === 2 ? 3 : 3;
    const nextStats =
      selectedTower.level < 3
        ? calculateTowerStats({ ...selectedTower, level: nextLevel }, towers)
        : selectedStats;

    return (
      <aside className="game-panel info-panel">
        <div className="panel-heading">
          <span>Selected Node</span>
          <h2>{definition.name}</h2>
        </div>
        <div className="selected-tower-visual" style={{ "--tower-color": definition.color } as React.CSSProperties}>
          <span>{definition.icon}</span>
          <img src={ASSETS.towers[selectedTower.type]} alt="" onError={hideBrokenImage} />
        </div>
        <div className="tower-level">Level {selectedTower.level}</div>
        <div className="tower-stat-grid">
          <div>
            <span>Damage</span>
            <strong>
              {Math.round(selectedStats.damage)}
              {selectedTower.level < 3 && <small> -&gt; {Math.round(nextStats.damage)}</small>}
            </strong>
          </div>
          <div>
            <span>Range</span>
            <strong>
              {Math.round(selectedStats.range)}
              {selectedTower.level < 3 && <small> -&gt; {Math.round(nextStats.range)}</small>}
            </strong>
          </div>
          <div>
            <span>Fire rate</span>
            <strong>{selectedStats.fireRate < 0.5 ? "Fast" : selectedStats.fireRate < 1 ? "Medium" : "Slow"}</strong>
          </div>
          <div>
            <span>Output</span>
            <strong>{selectedStats.boosted ? "+20% Boost" : "Standard"}</strong>
          </div>
        </div>
        <div className="info-actions">
          <button
            className="primary-game-button"
            type="button"
            disabled={selectedTower.level === 3 || credits < upgradeCost}
            onClick={onUpgrade}
          >
            {selectedTower.level === 3 ? "Max Level" : `Upgrade - ${upgradeCost}`}
          </button>
          <button type="button" onClick={onSell}>
            Sell - {refund}
          </button>
          <button type="button" onClick={onDeselect}>
            Deselect
          </button>
        </div>
      </aside>
    );
  }

  const wave = WAVES[currentWave - 1];
  const notable = wave.enemies
    .map((type) => ENEMY_TYPES[type].name)
    .filter((name, index, names) => names.indexOf(name) === index)
    .slice(0, 3);
  const cooldownPercent = Math.max(0, Math.min(100, ((25 - shieldCooldown) / 25) * 100));

  return (
    <aside className="game-panel info-panel">
      <div className="panel-heading">
        <span>Threat Monitor</span>
        <h2>Wave {currentWave}</h2>
      </div>
      <div className="wave-card">
        <strong>{wave.label}</strong>
        <span>{waveActive ? `${enemyCount} threats active` : `${wave.enemies.length} enemies incoming`}</span>
        <div className="threat-tags">
          {notable.map((name) => (
            <small key={name}>{name}</small>
          ))}
        </div>
      </div>
      <div className="info-actions">
        <button
          className={`primary-game-button ${waveActive ? "" : "is-ready"}`}
          type="button"
          disabled={waveActive}
          onClick={onStartWave}
        >
          <span aria-hidden="true">{waveActive ? "ON" : ">"}</span>{" "}
          {waveActive ? "Wave Running" : "Start Wave"}
        </button>
        <button
          className={`shield-button ${shieldActive ? "is-active" : ""}`}
          type="button"
          disabled={credits < 180 || shieldCooldown > 0 || shieldActive}
          onClick={onActivateShield}
          style={{ "--cooldown-progress": `${cooldownPercent}%` } as React.CSSProperties}
        >
          <span><i aria-hidden="true">S</i> WOTS+ Shield - 180</span>
          <small>
            {shieldActive ? "Shield active" : shieldCooldown > 0 ? `${Math.ceil(shieldCooldown)}s cooldown` : "Ready"}
          </small>
        </button>
        <button type="button" onClick={onToggleSpeed}>
          <span aria-hidden="true">x</span> Simulation Speed - {speed}x
        </button>
      </div>
    </aside>
  );
}

export default InfoPanel;

