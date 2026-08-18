import { HealthStatus, PhaseStatus, PhaseType, type TaskStatus } from "@prisma/client";
import { hasPendingIssues } from "@/lib/support";

export type PhaseForHealth = {
  type: PhaseType;
  plannedStart: Date | null;
  plannedEnd: Date | null;
  progress: number;
  status: PhaseStatus;
  taskStatuses?: TaskStatus[];
};

const WARNING_THRESHOLD = 15;
const DELAYED_THRESHOLD = 30;

function severity(status: HealthStatus): number {
  switch (status) {
    case HealthStatus.DELAYED:
      return 2;
    case HealthStatus.WARNING:
      return 1;
    default:
      return 0;
  }
}

export function computePhaseHealth(phase: PhaseForHealth, today: Date): HealthStatus {
  if (phase.status === PhaseStatus.COMPLETED) {
    return HealthStatus.NORMAL;
  }

  // SUPPORT is issue/event driven ("有事才有狀態"), not schedule driven: no
  // pending issues = NORMAL, any pending issue = WARNING. A project that
  // hasn't reached SUPPORT yet has no issues to speak of, so it's NORMAL
  // regardless of the phase's placeholder task data.
  if (phase.type === PhaseType.SUPPORT) {
    if (phase.status === PhaseStatus.NOT_STARTED) {
      return HealthStatus.NORMAL;
    }
    return hasPendingIssues((phase.taskStatuses ?? []).map((status) => ({ status })))
      ? HealthStatus.WARNING
      : HealthStatus.NORMAL;
  }

  if (!phase.plannedStart || !phase.plannedEnd) {
    return HealthStatus.NORMAL;
  }

  const totalMs = phase.plannedEnd.getTime() - phase.plannedStart.getTime();
  if (totalMs <= 0) {
    return HealthStatus.NORMAL;
  }

  const elapsedMs = today.getTime() - phase.plannedStart.getTime();
  const expectedProgress = Math.min(100, Math.max(0, (elapsedMs / totalMs) * 100));

  if (today.getTime() > phase.plannedEnd.getTime() && phase.progress < 100) {
    return HealthStatus.DELAYED;
  }
  if (phase.progress < expectedProgress - DELAYED_THRESHOLD) {
    return HealthStatus.DELAYED;
  }
  if (phase.progress < expectedProgress - WARNING_THRESHOLD) {
    return HealthStatus.WARNING;
  }
  return HealthStatus.NORMAL;
}

export function computeProjectHealth(phases: PhaseForHealth[], today: Date): HealthStatus {
  let worst: HealthStatus = HealthStatus.NORMAL;
  for (const phase of phases) {
    const health = computePhaseHealth(phase, today);
    if (severity(health) > severity(worst)) {
      worst = health;
    }
  }
  return worst;
}

export function resolveDisplayedHealth(
  computed: HealthStatus,
  override: HealthStatus | null
): HealthStatus {
  return override ?? computed;
}
