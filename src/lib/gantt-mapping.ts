import { ViewMode, type Task as GanttTask } from "gantt-task-react";
import { PHASE_LABEL, PHASE_ORDER } from "@/lib/phases";
import type { Skin } from "@/lib/skin";
import type { ProjectDetail } from "@/lib/types";

// The chart library colours bars inline, so the editorial skin has to hand it
// its own palette: grouping rows in ink, work bars in rule grey.
export const EDITORIAL_BAR_STRONG = {
  backgroundColor: "#0e0e0e",
  backgroundSelectedColor: "#0e0e0e",
  progressColor: "rgba(255,255,255,0.5)",
  progressSelectedColor: "rgba(255,255,255,0.5)",
};

export const EDITORIAL_BAR = {
  backgroundColor: "#d7d7d1",
  backgroundSelectedColor: "#c8c8c1",
  progressColor: "#0e0e0e",
  progressSelectedColor: "#0e0e0e",
};

const PHASE_ROW_PREFIX = "phase:";
export const DAY_MS = 24 * 60 * 60 * 1000;

export const GANTT_COLUMN_WIDTH: Record<ViewMode, number> = {
  [ViewMode.Hour]: 40,
  [ViewMode.QuarterDay]: 50,
  [ViewMode.HalfDay]: 60,
  [ViewMode.Day]: 65,
  [ViewMode.Week]: 180,
  [ViewMode.Month]: 300,
  [ViewMode.Year]: 350,
};

export function phaseRowId(phaseId: string): string {
  return `${PHASE_ROW_PREFIX}${phaseId}`;
}

export function isPhaseRowId(id: string): boolean {
  return id.startsWith(PHASE_ROW_PREFIX);
}

// Flattens a project's phases/tasks into gantt-task-react's row format: one
// "project" row per fixed phase (grouping header, drag-disabled) followed by
// its tasks/milestones, with `dependencies` set from predecessorLinks so the
// library draws the arrows.
export function buildGanttTasks(project: ProjectDetail, skin: Skin = "classic"): GanttTask[] {
  const rows: GanttTask[] = [];
  const editorial = skin === "editorial";
  const orderedPhases = [...project.phases].sort(
    (a, b) => PHASE_ORDER.indexOf(a.type) - PHASE_ORDER.indexOf(b.type)
  );

  for (const phase of orderedPhases) {
    const taskTimes = phase.tasks.flatMap((t) => [
      new Date(t.startDate).getTime(),
      new Date(t.endDate).getTime(),
    ]);

    const start = phase.plannedStart
      ? new Date(phase.plannedStart)
      : new Date(taskTimes.length ? Math.min(...taskTimes) : Date.now());
    let end = phase.plannedEnd
      ? new Date(phase.plannedEnd)
      : new Date(taskTimes.length ? Math.max(...taskTimes) : Date.now() + DAY_MS);
    if (end.getTime() <= start.getTime()) {
      end = new Date(start.getTime() + DAY_MS);
    }

    rows.push({
      id: phaseRowId(phase.id),
      type: "project",
      name: PHASE_LABEL[phase.type],
      start,
      end,
      progress: phase.progress,
      isDisabled: true,
      styles: editorial ? EDITORIAL_BAR_STRONG : undefined,
    });

    for (const task of phase.tasks) {
      const taskStart = new Date(task.startDate);
      let taskEnd = new Date(task.endDate);
      if (taskEnd.getTime() <= taskStart.getTime()) {
        taskEnd = new Date(taskStart.getTime() + DAY_MS);
      }

      rows.push({
        id: task.id,
        type: task.isMilestone ? "milestone" : "task",
        name: task.name,
        start: taskStart,
        end: taskEnd,
        progress: task.progress,
        project: phaseRowId(phase.id),
        dependencies: task.predecessorLinks.map((link) => link.predecessorId),
        // SUPPORT tasks are pending/resolved issues managed via
        // SupportIssuesPanel, not drag-editable schedule items.
        isDisabled: phase.type === "SUPPORT",
        styles: editorial ? EDITORIAL_BAR : undefined,
      });
    }
  }

  return rows;
}
