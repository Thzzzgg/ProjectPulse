"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useProjectDetail } from "@/hooks/useProjectDetail";
import { useProjectRealtime } from "@/hooks/useProjectRealtime";
import { useSkin } from "@/components/theme/SkinProvider";
import { ProjectHealthBadge } from "@/components/projects/ProjectHealthBadge";
import { PhaseStepper } from "@/components/projects/PhaseStepper";
import { HistoryTimeline } from "@/components/projects/HistoryTimeline";
import { EditProjectForm } from "@/components/projects/EditProjectForm";
import { SupportIssuesPanel } from "@/components/projects/SupportIssuesPanel";
import { DependencyManager } from "@/components/gantt/DependencyManager";

const ProjectGanttChart = dynamic(
  () => import("@/components/gantt/ProjectGanttChart").then((mod) => mod.ProjectGanttChart),
  {
    ssr: false,
    loading: () => <div className="py-12 text-center text-slate-400">載入甘特圖中…</div>,
  }
);

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const { isEditorial } = useSkin();
  const { data: project, isLoading, isError } = useProjectDetail(projectId);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  useProjectRealtime(projectId);

  const shell = isEditorial
    ? "ed-container ed-enter pb-24 pt-10"
    : "mx-auto max-w-6xl px-6 py-8";

  if (isLoading)
    return (
      <div className={shell}>
        <p className={isEditorial ? "ed-mono" : "text-slate-500"}>載入中…</p>
      </div>
    );
  if (isError || !project)
    return (
      <div className={shell}>
        <p className={isEditorial ? "ed-mono text-[var(--alarm-ink)]" : "text-red-600"}>
          找不到專案，或讀取失敗。
        </p>
      </div>
    );

  const supportPhase = project.phases.find((p) => p.type === "SUPPORT");
  const health = project.healthOverride ?? project.healthStatus;

  return (
    <div className={shell}>
      {conflictMessage && (
        <div
          className={
            isEditorial
              ? "mb-6 flex items-center justify-between border border-[var(--alarm)] px-4 py-3"
              : "mb-4 flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800"
          }
        >
          <span className={isEditorial ? "ed-mono text-[var(--alarm-ink)]" : undefined}>
            {conflictMessage}
          </span>
          <button
            type="button"
            onClick={() => setConflictMessage(null)}
            className={isEditorial ? "ed-mono" : "text-amber-600 hover:text-amber-900"}
            aria-label="關閉提示"
          >
            ×
          </button>
        </div>
      )}

      {isEditorial ? (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--ink)] pt-4">
            <Link href="/" className="ed-eyebrow ed-eyebrow--ink">
              ← 專案總覽
            </Link>
            <p className="ed-eyebrow">現場 / Site</p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <h1 className="ed-display" style={{ fontSize: "clamp(2rem, 4.6vw, 4rem)" }}>
                {project.name}
              </h1>
              <p className="ed-mono mt-4">
                {project.clientName ? `${project.clientName} · ` : ""}
                {project.address}
              </p>
              {project.geocodeStatus === "FAILED" && (
                <p className="ed-mono mt-2 text-[var(--alarm-ink)]">
                  地址還沒定位成功，這個專案不會出現在地圖上。編輯地址後會自動重試。
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 lg:col-span-4 lg:justify-end lg:pb-2">
              <ProjectHealthBadge status={health} />
              <span className="ed-tag" data-tone="ink">
                {project.overallProgress}%
              </span>
              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className="ed-btn ed-btn--ghost"
              >
                <span>{isEditing ? "取消編輯" : "編輯"}</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="mb-2 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <p className="text-sm text-slate-500">
              {project.clientName ? `${project.clientName} · ` : ""}
              {project.address}
            </p>
            {project.geocodeStatus === "FAILED" && (
              <p className="mt-1 text-xs text-amber-600">
                ⚠ 地址尚未成功定位，不會顯示在地圖上。可點擊「編輯」修正地址後重試。
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <ProjectHealthBadge status={health} />
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              {isEditing ? "取消編輯" : "編輯"}
            </button>
          </div>
        </div>
      )}

      {isEditing && (
        <div className="mt-6">
          <EditProjectForm
            project={project}
            onConflict={setConflictMessage}
            onDone={() => setIsEditing(false)}
          />
        </div>
      )}

      <div className={isEditorial ? "my-12" : "my-6"}>
        <PhaseStepper phases={project.phases} currentPhase={project.currentPhase} />
      </div>

      <div className={isEditorial ? "flex flex-col gap-14" : "flex flex-col gap-6"}>
        <ProjectGanttChart project={project} onConflict={setConflictMessage} />
        {supportPhase && (
          <SupportIssuesPanel
            project={project}
            supportPhase={supportPhase}
            onConflict={setConflictMessage}
          />
        )}
        <DependencyManager project={project} onConflict={setConflictMessage} />
        <HistoryTimeline projectId={project.id} />
      </div>
    </div>
  );
}
