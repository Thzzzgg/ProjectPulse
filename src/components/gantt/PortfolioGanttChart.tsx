"use client";

import "gantt-task-react/dist/index.css";
import { useMemo, useState } from "react";
import { Gantt, ViewMode, type Task as GanttTask } from "gantt-task-react";
import { useRouter } from "next/navigation";
import { GANTT_COLUMN_WIDTH } from "@/lib/gantt-mapping";
import { buildPortfolioRows, projectIdFromPortfolioRowId } from "@/lib/portfolio-gantt-mapping";
import { useSkin } from "@/components/theme/SkinProvider";
import { GanttToolbar } from "./GanttToolbar";
import type { ProjectListItem } from "@/lib/types";

export function PortfolioGanttChart({ projects }: { projects: ProjectListItem[] }) {
  const router = useRouter();
  const { skin, isEditorial } = useSkin();
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Month);
  const [expandedProjectIds, setExpandedProjectIds] = useState<Set<string>>(new Set());

  const rows = useMemo(
    () => buildPortfolioRows(projects, expandedProjectIds, skin),
    [projects, expandedProjectIds, skin]
  );

  function handleExpanderClick(task: GanttTask) {
    const projectId = projectIdFromPortfolioRowId(task.id);
    if (!projectId) return;
    setExpandedProjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  }

  function handleDoubleClick(task: GanttTask) {
    const projectId = projectIdFromPortfolioRowId(task.id);
    if (projectId) router.push(`/projects/${projectId}`);
  }

  if (rows.length === 0) {
    return (
      <p className={isEditorial ? "ed-mono" : "text-sm text-slate-400"}>尚無專案資料</p>
    );
  }

  const chart = (
    <Gantt
      tasks={rows}
      viewMode={viewMode}
      onExpanderClick={handleExpanderClick}
      onDoubleClick={handleDoubleClick}
      listCellWidth="180px"
      columnWidth={GANTT_COLUMN_WIDTH[viewMode]}
      locale="zh-TW"
    />
  );

  if (isEditorial) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <p className="ed-eyebrow">檢視單位</p>
          <GanttToolbar viewMode={viewMode} onViewModeChange={setViewMode} />
        </div>
        <div className="ed-panel ed-sheet overflow-x-auto">{chart}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">全部專案時間軸</h2>
        <GanttToolbar viewMode={viewMode} onViewModeChange={setViewMode} />
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">{chart}</div>
      <p className="text-xs text-slate-400">點擊列可展開/收合四個階段，雙擊列可前往該專案詳細頁。</p>
    </div>
  );
}
