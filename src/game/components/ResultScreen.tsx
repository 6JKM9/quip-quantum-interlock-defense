import { useEffect, useState } from "react";
import { loadProgress, recordRun, type StoredProgress } from "../progressStore";
import type { GameStats } from "../gameTypes";

type ResultScreenProps = {
  runId: string;
  victory: boolean;
  score: number;
  credits: number;
  wave: number;
  stats: GameStats;
  onRestart: () => void;
  onReturnToMenu: () => void;
};

function ResultScreen({
  runId,
  victory,
  score,
  credits,
  wave,
  stats,
  onRestart,
  onReturnToMenu,
}: ResultScreenProps) {
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());

  useEffect(() => {
    setProgress(recordRun(runId, score, wave, stats));
  }, [runId, score, wave, stats]);

  if (victory) {
    return (
      <div className="game-modal-layer result-layer victory-layer">
        <section className="victory-screen" aria-modal="true" role="dialog">
          <div className="victory-confetti" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => (
              <i key={index} style={{ "--confetti-index": index } as React.CSSProperties} />
            ))}
          </div>
          <div className="victory-badge">
            <span aria-hidden="true">★</span>
            <strong>Victory</strong>
            <span aria-hidden="true">★</span>
          </div>
          <div className="victory-core" aria-hidden="true">
            <span className="victory-ring victory-ring-one" />
            <span className="victory-ring victory-ring-two" />
            <span className="victory-ring victory-ring-three" />
            <img src="/quip-logo.png" alt="" />
          </div>
          <div className="victory-copy">
            <h2>Network Secured</h2>
            <p>Congratulations, Operator. You defended the vault before Q-Day.</p>
            <small>Quantum Interlock Defense complete.</small>
          </div>
          <div className="result-stats victory-stats">
            <div><span>Final Score</span><strong>{score.toLocaleString()}</strong></div>
            <div><span>Best Score</span><strong>{progress.bestScore.toLocaleString()}</strong></div>
            <div><span>Waves Cleared</span><strong>{stats.wavesCleared}</strong></div>
            <div><span>Credits Earned</span><strong>{stats.creditsEarned}</strong></div>
            <div><span>Enemies Defeated</span><strong>{stats.enemiesDefeated}</strong></div>
            <div><span>Tasks Verified</span><strong>{stats.tasksVerified}</strong></div>
          </div>
          <div className="result-actions victory-actions">
            <button className="primary-game-button" type="button" onClick={onRestart}>
              Play Again
            </button>
            <button type="button" onClick={onReturnToMenu}>Return to Menu</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="game-modal-layer result-layer">
      <section className="game-modal result-screen" aria-modal="true" role="dialog">
        <span className="modal-eyebrow">Network Alert</span>
        <h2>Vault Compromised</h2>
        <p>Quantum threats breached the network.</p>
        <div className="result-stats">
          <div><span>Final Score</span><strong>{score.toLocaleString()}</strong></div>
          <div><span>Best Score</span><strong>{progress.bestScore.toLocaleString()}</strong></div>
          <div><span>Wave Reached</span><strong>{wave}</strong></div>
          <div><span>Highest Wave</span><strong>{progress.highestWave}</strong></div>
          <div><span>Enemies Defeated</span><strong>{stats.enemiesDefeated}</strong></div>
          <div><span>Tasks Verified</span><strong>{stats.tasksVerified}</strong></div>
        </div>
        <div className="result-actions">
          <button className="primary-game-button" type="button" onClick={onRestart}>
            Try Again
          </button>
          <button type="button" onClick={onReturnToMenu}>Return to Menu</button>
        </div>
      </section>
    </div>
  );
}

export default ResultScreen;
