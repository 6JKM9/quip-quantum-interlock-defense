import type { GameStats } from "./gameTypes";

const PROGRESS_KEY = "quip-qid-progress";

export type StoredProgress = {
  bestScore: number;
  highestWave: number;
  totalEnemiesDefeated: number;
  totalTasksVerified: number;
  lastRecordedRunId?: string;
};

const initialProgress: StoredProgress = {
  bestScore: 0,
  highestWave: 0,
  totalEnemiesDefeated: 0,
  totalTasksVerified: 0,
};

export function loadProgress(): StoredProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) {
      return initialProgress;
    }
    return { ...initialProgress, ...JSON.parse(raw) } as StoredProgress;
  } catch {
    return initialProgress;
  }
}

export function recordRun(runId: string, score: number, wave: number, stats: GameStats): StoredProgress {
  const current = loadProgress();
  if (current.lastRecordedRunId === runId) {
    return current;
  }

  const next: StoredProgress = {
    bestScore: Math.max(current.bestScore, Math.floor(score)),
    highestWave: Math.max(current.highestWave, wave),
    totalEnemiesDefeated: current.totalEnemiesDefeated + stats.enemiesDefeated,
    totalTasksVerified: current.totalTasksVerified + stats.tasksVerified,
    lastRecordedRunId: runId,
  };

  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    return next;
  }

  return next;
}
