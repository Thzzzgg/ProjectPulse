"use client";

import "gantt-task-react/dist/index.css";
import { useMemo, useState } from "react";
import { Gantt, ViewMode, type Task as GanttTask } from "gantt-task-react";
import { useQueryClient } from "@tanstack/react-query";
import { buildGanttTasks, isPhaseRowId, GANTT_COLUMN_WIDTH } from "@/lib/gantt-mapping";
import { apiFetch, ApiError } from "@/lib/api-client";
import { projectDetailQueryKey } from "@/hooks/useProjectDetail";
import { projectsQueryKey } from "@/hooks/useProjects";
import { projectHistoryQueryKey } from "@/hooks/useProjectHistory";
import { useSurface } from "@/components/theme/useSurface";
import { GanttToolbar } from "./GanttToolbar";
import type { ProjectDetail } from "@/lib/types";

export function ProjectGanttChart({
  project,
  onConflict,
}: {
  project: ProjectDetail;
  onConflict: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const s = useSurface();
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Week);

  const ganttTasks = useMemo(() => buildGanttTasks(project, s.skin), [project, s.skin]);

  const versionByTaskId = useMemo(() => {
    const map = new Map<string, number>();
    for (const phase of project.phases) {
      for (const task of phase.tasks) map.set(task.id, task.version);
    }
    return map;
  }, [project]);

  async function persistTaskChange(taskId: string, patch: Record<string, unknown>): Promise<boolean> {
    const version = versionByTaskId.get(taskId);
    if (version === undefined) return false;

    try {
      await apiFetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ ...patch, version }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) }),
        queryClient.invalidateQueries({ queryKey: projectsQueryKey() }),
        queryClient.invalidateQueries({ queryKey: projectHistoryQueryKey(project.id) }),
      ]);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        onConflict("此任務已被其他使用者更新，已顯示最新資料");
      } else {
        onConflict(err instanceof Error ? err.message : "更新失敗，請稍後再試");
      }
      // Always resync with the server after a failed write so the chart
      // reflects reality rather than a reverted-but-now-stale local guess.
      await queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) });
      return false;
    }
  }

  async function handleDateChange(ganttTask: GanttTask): Promise<boolean> {
    if (isPhaseRowId(ganttTask.id)) return false;
    return persistTaskChange(ganttTask.id, {
      startDate: ganttTask.start.toISOString(),
      endDate: ganttTask.end.toISOString(),
    });
  }

  async function handleProgressChange(ganttTask: GanttTask): Promise<boolean> {
    if (isPhaseRowId(ganttTask.id)) return false;
    return persistTaskChange(ganttTask.id, { progress: Math.round(ganttTask.progress) });
  }

  if (ganttTasks.length === 0) {
    return <p className={s.muted}>尚無任務可顯示</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className={s.isEditorial ? "ed-title text-[1.5rem]" : "font-medium"}>甘特圖</h2>
        <GanttToolbar viewMode={viewMode} onViewModeChange={setViewMode} />
      </div>
      <div
        className={
          s.isEditorial
            ? "ed-panel ed-sheet overflow-x-auto"
            : "overflow-x-auto rounded-xl border border-slate-200 bg-white"
        }
      >
        <Gantt
          tasks={ganttTasks}
          viewMode={viewMode}
          onDateChange={handleDateChange}
          onProgressChange={handleProgressChange}
          listCellWidth="160px"
          columnWidth={GANTT_COLUMN_WIDTH[viewMode]}
          locale="zh-TW"
        />
      </div>
    </div>
  );
}
