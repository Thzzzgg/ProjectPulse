"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useProjects } from "@/hooks/useProjects";
import { useProjectsOverviewRealtime } from "@/hooks/useProjectsOverviewRealtime";
import { ProjectHealthBadge } from "@/components/projects/ProjectHealthBadge";
import { PHASE_ICON, PHASE_LABEL } from "@/lib/ui";

const PortfolioGanttChart = dynamic(
  () => import("@/components/gantt/PortfolioGanttChart").then((mod) => mod.PortfolioGanttChart),
  {
    ssr: false,
    loading: () => <div className="py-12 text-center text-slate-400">載入時間軸中…</div>,
  }
);

// The original overview page, untouched, so the switch shows a real before/after.
export function ClassicHome() {
  const { data: projects, isLoading, isError } = useProjects();
  useProjectsOverviewRealtime();

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">專案總覽</h1>
        <span className="text-sm text-slate-500">{projects ? `共 ${projects.length} 個專案` : ""}</span>
      </div>

      {isLoading && <p className="text-slate-500">載入中…</p>}
      {isError && <p className="text-red-600">讀取專案清單失敗，請稍後再試。</p>}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects?.map((project) => (
          <Link
            key={project.id}
            href={`/projects/${project.id}`}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-medium leading-snug">{project.name}</h2>
              <ProjectHealthBadge status={project.healthOverride ?? project.healthStatus} />
            </div>
            <p className="text-sm text-slate-500">{project.address}</p>
            <div className="mt-auto flex items-center justify-between text-sm">
              <span>
                {PHASE_ICON[project.currentPhase]} {PHASE_LABEL[project.currentPhase]}
              </span>
              <span className="font-semibold">{project.overallProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-slate-900"
                style={{ width: `${project.overallProgress}%` }}
              />
            </div>
          </Link>
        ))}
      </div>

      {projects && projects.length > 0 && <PortfolioGanttChart projects={projects} />}
    </div>
  );
}
