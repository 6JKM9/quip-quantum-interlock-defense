import type { UsefulWorkTask } from "../gameTypes";

type UsefulWorkModalProps = {
  task: UsefulWorkTask;
  result: "correct" | "wrong" | null;
  onAnswer: (index: number) => void;
  onContinue: () => void;
};

function UsefulWorkModal({ task, result, onAnswer, onContinue }: UsefulWorkModalProps) {
  const taskIcon =
    task.title === "Route Optimization" ? "R" :
      task.title === "Solver Selection" ? "S" :
        task.title === "Security Patch" ? "W" :
          task.title === "Threat Detection" ? "D" :
            task.title === "Compute Allocation" ? "C" :
              task.title === "Node Reliability" ? "N" :
                task.title === "Vault Protection" ? "V" : "E";

  return (
    <div className="game-modal-layer">
      <section className="game-modal useful-work-modal" aria-modal="true" role="dialog">
        <div className="task-header">
          <span className="task-icon" aria-hidden="true">{taskIcon}</span>
          <div>
            <span className="modal-eyebrow">Proof of Useful Work</span>
            <h2>Useful Work Task</h2>
          </div>
        </div>
        <div className="task-progress" aria-hidden="true"><i /></div>
        <div className="task-card">
          <span>{task.title}</span>
          <strong>{task.question}</strong>
          <small>Reward: +{task.reward} QUIP Credits</small>
        </div>
        <div className="task-choices">
          {task.choices.map((choice, index) => (
            <button
              key={choice}
              className={result === null ? "" : "is-locked"}
              type="button"
              disabled={result !== null}
              onClick={() => onAnswer(index)}
            >
              {choice}
            </button>
          ))}
        </div>
        {result && (
          <div className={`task-result result-${result}`}>
            <strong>{result === "correct" ? "Useful Work Verified" : "Suboptimal Result"}</strong>
            <span>{result === "correct" ? `+${task.reward} QUIP Credits` : "No bonus awarded. The simulation continues."}</span>
            <small>{task.explanation}</small>
          </div>
        )}
        {result && (
          <button className="primary-game-button" type="button" onClick={onContinue}>
            Continue Defense
          </button>
        )}
      </section>
    </div>
  );
}

export default UsefulWorkModal;
