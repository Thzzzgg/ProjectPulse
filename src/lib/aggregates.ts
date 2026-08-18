import type { Prisma, PhaseType } from "@prisma/client";
import { computePhaseProgress, computeProjectProgress } from "@/lib/progress";
import { computeProjectHealth } from "@/lib/health";
import { computeSupportStats } from "@/lib/support";
import { PHASE_ORDER, PROGRESS_PHASE_ORDER } from "@/lib/phases";
import type { TransactionClient } from "@/lib/audit";

// Recomputes phase.progress for every phase of a project, then
// project.overallProgress and project.healthStatus, inside the given
// transaction. Called after any task or phase mutation that could shift
// progress or schedule. Cheap at demo scale (a handful of phases/tasks
// per project) so we recompute everything rather than track deltas.
export async function recomputeProjectAggregates(
  tx: TransactionClient,
  projectId: string
): Promise<{
  phases: Prisma.PhaseGetPayload<{ include: { tasks: true } }>[];
  overallProgress: number;
  healthStatus: "NORMAL" | "WARNING" | "DELAYED";
  currentPhase: PhaseType;
}> {
  const phases = await tx.phase.findMany({
    where: { projectId },
    include: { tasks: true },
  });

  const today = new Date();
  const progressByType = new Map<string, number>();

  for (const phase of phases) {
    // SUPPORT phases don't track "% progress" — its tasks are
    // pending/resolved issues, so we store the resolved ratio instead of a
    // duration-weighted task-progress average.
    const progress =
      phase.type === "SUPPORT"
        ? computeSupportStats(phase.tasks).resolvedPercent
        : computePhaseProgress(
            phase.tasks.map((t) => ({ startDate: t.startDate, endDate: t.endDate, progress: t.progress }))
          );
    if (progress !== phase.progress) {
      await tx.phase.update({ where: { id: phase.id }, data: { progress } });
    }
    phase.progress = progress;
    progressByType.set(phase.type, progress);
  }

  const orderedProgress = PROGRESS_PHASE_ORDER.map((type) => progressByType.get(type) ?? 0);
  const overallProgress = computeProjectProgress(orderedProgress);
  const healthStatus = computeProjectHealth(
    phases.map((p) => ({
      type: p.type,
      plannedStart: p.plannedStart,
      plannedEnd: p.plannedEnd,
      progress: p.progress,
      status: p.status,
      taskStatuses: p.tasks.map((t) => t.status),
    })),
    today
  );

  const statusByType = new Map(phases.map((p) => [p.type, p.status]));
  let currentPhase = PHASE_ORDER[0];
  for (const type of PHASE_ORDER) {
    if (statusByType.get(type) !== "NOT_STARTED") {
      currentPhase = type;
    }
  }

  await tx.project.update({
    where: { id: projectId },
    data: { overallProgress, healthStatus, currentPhase },
  });

  return { phases, overallProgress, healthStatus, currentPhase };
}
