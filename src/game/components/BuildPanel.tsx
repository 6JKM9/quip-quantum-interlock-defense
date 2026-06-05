import { TOWER_ORDER, TOWER_TYPES } from "../gameData";
import { ASSETS, hideBrokenImage } from "../gameAssets";
import type { TowerType } from "../gameTypes";

type BuildPanelProps = {
  credits: number;
  selectedType: TowerType | null;
  onSelect: (type: TowerType) => void;
};

function BuildPanel({ credits, selectedType, onSelect }: BuildPanelProps) {
  return (
    <aside className="game-panel build-panel">
      <div className="panel-heading">
        <span>Compute Defense</span>
        <h2>Build Nodes</h2>
      </div>
      <div className="build-options">
        {TOWER_ORDER.map((type) => {
          const tower = TOWER_TYPES[type];
          const disabled = credits < tower.cost;
          const shortfall = Math.max(0, tower.cost - Math.floor(credits));
          return (
            <button
              key={type}
              className={`build-option ${selectedType === type ? "is-selected" : ""} ${disabled ? "is-locked" : ""}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(type)}
              style={{ "--tower-color": tower.color } as React.CSSProperties}
            >
              <span className="build-icon">
                <span className="build-icon-fallback">{tower.icon}</span>
                <img src={ASSETS.towers[type]} alt="" onError={hideBrokenImage} />
              </span>
              <span className="build-copy">
                <strong>{tower.name}</strong>
                <small>{disabled ? `Short ${shortfall}` : tower.role}</small>
              </span>
              <span className="build-cost">{disabled ? `Need ${tower.cost}` : tower.cost}</span>
            </button>
          );
        })}
      </div>
      <p className="panel-hint">Select a node, then choose a glowing socket.</p>
    </aside>
  );
}

export default BuildPanel;
