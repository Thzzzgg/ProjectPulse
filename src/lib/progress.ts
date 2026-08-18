export type TaskForProgress = {
  startDate: Date;
  endDate: Date;
  progress: number;
};

export function computePhaseProgress(tasks: TaskForProgress[]): number {
  if (tasks.length === 0) {
    return 0;
  }

  let totalWeight = 0;
  let weightedSum = 0;
  for (const task of tasks) {
    const durationMs = Math.max(1, task.endDate.getTime() - task.startDate.getTime());
    totalWeight += durationMs;
    weightedSum += durationMs * task.progress;
  }

  if (totalWeight === 0) {
    return 0;
  }

  return Math.round(weightedSum / totalWeight);
}

export function computeProjectProgress(phaseProgressValues: number[]): number {
  if (phaseProgressValues.length === 0) {
    return 0;
  }
  const sum = phaseProgressValues.reduce((acc, value) => acc + value, 0);
  return Math.round(sum / phaseProgressValues.length);
}
