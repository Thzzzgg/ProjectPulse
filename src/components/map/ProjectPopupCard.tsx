"use client";

import Link from "next/link";
import { ProjectHealthBadge } from "@/components/projects/ProjectHealthBadge";
import { useSkin } from "@/components/theme/SkinProvider";
import { PHASE_ICON, PHASE_LABEL } from "@/lib/ui";
import type { ProjectListItem } from "@/lib/types";

export function ProjectPopupCard({ project }: { project: ProjectListItem }) {
  const { isEditorial } = useSkin();
  const health = project.healthOverride ?? project.healthStatus;

  if (isEditorial) {
    return (
      <div className="flex min-w-[220px] flex-col gap-3">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--rule)] pb-2">
          <span className="ed-card__name text-[0.95rem]">{project.name}</span>
          <ProjectHealthBadge status={health} />
        </div>
        <p className="ed-mono">{project.address}</p>
        <div className="flex items-center justify-between">
          <span className="ed-tag" data-tone="ink">
            {PHASE_LABEL[project.currentPhase]}
          </span>
          <span className="ed-spine__value">{project.overallProgress}%</span>
        </div>
        <Link href={`/projects/${project.id}`} className="ed-btn justify-center">
          <span>看詳細進度</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-w-[200px] flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{project.name}</span>
        <ProjectHealthBadge status={health} />
      </div>
      <p className="text-xs text-slate-500">{project.address}</p>
      <div className="flex items-center justify-between text-xs">
        <span>
          {PHASE_ICON[project.currentPhase]} {PHASE_LABEL[project.currentPhase]}
        </span>
        <span className="font-semibold">{project.overallProgress}%</span>
      </div>
      <Link
        href={`/projects/${project.id}`}
        className="mt-1 rounded bg-slate-900 px-2 py-1 text-center text-xs font-medium text-white hover:bg-slate-700"
      >
        查看詳細進度
      </Link>
    </div>
  );
}
