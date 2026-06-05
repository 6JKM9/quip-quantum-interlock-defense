type HudProps = {
  wave: number;
  totalWaves: number;
  credits: number;
  health: number;
  score: number;
  comboCount: number;
  comboProgress: number;
  efficiency: string;
  onPause: () => void;
  onReturnToMenu: () => void;
};

function Hud({
  wave,
  totalWaves,
  credits,
  health,
  score,
  comboCount,
  comboProgress,
  efficiency,
  onPause,
  onReturnToMenu,
}: HudProps) {
  return (
    <header className="game-hud">
      <div className="game-brand">
        <div className="game-logo-tile">
          <img src="/quip-logo.png" alt="Quip logo" />
        </div>
        <div>
          <span>Fan-made concept game</span>
          <strong>Quantum Interlock Defense</strong>
        </div>
      </div>

      <div className="hud-stats" aria-label="Game resources">
        <div className="hud-stat">
          <span>Wave</span>
          <strong className="hud-value" key={wave}>
            <i className="hud-icon hud-icon-wave" aria-hidden="true">W</i>
            {wave} / {totalWaves}
          </strong>
        </div>
        <div className="hud-stat hud-credit">
          <span>QUIP Credits</span>
          <strong className="hud-value" key={Math.floor(credits)}>
            <i className="hud-icon hud-icon-credit" aria-hidden="true">Q</i>
            {Math.floor(credits).toLocaleString()}
          </strong>
        </div>
        <div className="hud-stat hud-health">
          <span>Vault Health</span>
          <strong className="hud-value" key={Math.max(0, Math.ceil(health))}>
            <i className="hud-icon hud-icon-health" aria-hidden="true">H</i>
            {Math.max(0, Math.ceil(health))}
          </strong>
        </div>
        <div className="hud-stat">
          <span>Score</span>
          <strong className="hud-value" key={Math.floor(score)}>
            <i className="hud-icon hud-icon-score" aria-hidden="true">S</i>
            {Math.floor(score).toLocaleString()}
          </strong>
        </div>
        <div className={`hud-stat hud-efficiency ${comboCount > 0 ? "combo-active" : ""}`}>
          <span>{comboCount > 0 ? `Combo x${comboCount}` : "Efficiency"}</span>
          <strong>{efficiency}</strong>
          <i style={{ "--combo-progress": comboProgress / 100 } as React.CSSProperties} />
        </div>
      </div>

      <div className="hud-actions">
        <button type="button" onClick={onPause}>
          <span aria-hidden="true">II</span> Pause
        </button>
        <button type="button" onClick={onReturnToMenu}>
          <span aria-hidden="true">☰</span> Menu
        </button>
      </div>
    </header>
  );
}

export default Hud;
