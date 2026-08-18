import type { TaskStatus } from "@prisma/client";

// SUPPORT-phase tasks represent issues/events ("有事才有狀態"), not
// scheduled work — they carry a simple pending/resolved state (DONE =
// resolved) instead of a progress percentage.
export type IssueForStats = { status: TaskStatus };

export function hasPendingIssues(tasks: IssueForStats[]): boolean {
  return tasks.some((t) => t.status !== "DONE");
}

export function computeSupportStats(tasks: IssueForStats[]): {
  total: number;
  pending: number;
  resolved: number;
  resolvedPercent: number;
} {
  const total = tasks.length;
  const resolved = tasks.filter((t) => t.status === "DONE").length;
  const pending = total - resolved;
  const resolvedPercent = total === 0 ? 0 : Math.round((resolved / total) * 100);
  return { total, pending, resolved, resolvedPercent };
}
