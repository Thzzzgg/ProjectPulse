import type { Task as GanttTask } from "gantt-task-react";
import { PHASE_LABEL, PHASE_ORDER } from "@/lib/phases";
import { HEALTH_COLOR } from "@/lib/ui";
import { DAY_MS, EDITORIAL_BAR } from "@/lib/gantt-mapping";
import type { Skin } from "@/lib/skin";
import type { ProjectListItem } from "@/lib/types";

// Editorial keeps the portfolio monochrome unless a project needs attention.
const EDITORIAL_HEALTH_COLOR = {
  NORMAL: "#0e0e0e",
  WARNING: "#8a6208",
  DELAYED: "#ff3d00",
} as const;

const PROJECT_ROW_PREFIX = "project:";
const PHASE_ROW_PREFIX = "phase:";

export function portfolioProjectRowId(projectId: string): string {
  return `${PROJECT_ROW_PREFIX}${projectId}`;
}

// Encodes the owning project id in the row id itself (`phase:{projectId}:{phaseId}`)
// so double-click navigation doesn't need a separate phase->project lookup table.
function portfolioPhaseRowId(projectId: string, phaseId: string): string {
  return `${PHASE_ROW_PREFIX}${projectId}:${phaseId}`;
}

// Given a row id from this mapping, returns the project id to navigate to,
// or null if the row isn't one of ours (defensive — shouldn't happen).
export function projectIdFromPortfolioRowId(rowId: string): string | null {
  if (rowId.startsWith(PROJECT_ROW_PREFIX)) return rowId.slice(PROJECT_ROW_PREFIX.length);
  if (rowId.startsWith(PHASE_ROW_PREFIX)) {
    const [, projectId] = rowId.split(":");
    return projectId ?? null;
  }
  return null;
}

// One collapsible "project" row per project (colored by health, spans its
// phases' full date range) with the 4 fixed phases as children, shown when
// expanded. Read-only overview — no drag handlers — editing happens on the
// project detail page's own Gantt.
export function buildPortfolioRows(
  projects: ProjectListItem[],
  expandedProjectIds: Set<string>,
  skin: Skin = "classic"
): GanttTask[] {
  const rows: GanttTask[] = [];
  const editorial = skin === "editorial";

  for (const project of projects) {
    const phaseTimes = project.phases
      .flatMap((p) => [p.plannedStart, p.plannedEnd])
      .filter((d): d is Date => d != null)
      .map((d) => new Date(d).getTime());

    const start = phaseTimes.length ? new Date(Math.min(...phaseTimes)) : new Date();
    let end = phaseTimes.length ? new Date(Math.max(...phaseTimes)) : new Date(start.getTime() + DAY_MS);
    if (end.getTime() <= start.getTime()) {
      end = new Date(start.getTime() + DAY_MS);
    }

    const health = project.healthOverride ?? project.healthStatus;
    const color = editorial ? EDITORIAL_HEALTH_COLOR[health] : HEALTH_COLOR[health];

    rows.push({
      id: portfolioProjectRowId(project.id),
      type: "project",
      name: project.name,
      start,
      end,
      progress: project.overallProgress,
      isDisabled: true,
      hideChildren: !expandedProjectIds.has(project.id),
      styles: {
        backgroundColor: color,
        backgroundSelectedColor: color,
        progressColor: "rgba(255,255,255,0.55)",
        progressSelectedColor: "rgba(255,255,255,0.55)",
      },
    });

    const orderedPhases = [...project.phases].sort(
      (a, b) => PHASE_ORDER.indexOf(a.type) - PHASE_ORDER.indexOf(b.type)
    );
    for (const phase of orderedPhases) {
      const phaseStart = phase.plannedStart ? new Date(phase.plannedStart) : start;
      let phaseEnd = phase.plannedEnd ? new Date(phase.plannedEnd) : new Date(phaseStart.getTime() + DAY_MS);
      if (phaseEnd.getTime() <= phaseStart.getTime()) {
        phaseEnd = new Date(phaseStart.getTime() + DAY_MS);
      }

      rows.push({
        id: portfolioPhaseRowId(project.id, phase.id),
        type: "task",
        name: PHASE_LABEL[phase.type],
        start: phaseStart,
        end: phaseEnd,
        progress: phase.progress,
        project: portfolioProjectRowId(project.id),
        isDisabled: true,
        styles: editorial ? EDITORIAL_BAR : undefined,
      });
    }
  }

  return rows;
}
