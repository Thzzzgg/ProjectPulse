"use client";

import Link from "next/link";
import { useRef, type MouseEvent } from "react";
import type { HealthStatus } from "@prisma/client";
import type { ProjectListItem } from "@/lib/types";
import { HEALTH_LABEL, PHASE_LABEL } from "@/lib/ui";
import { SitePlate } from "./SitePlate";
import { PhaseSpine } from "./PhaseSpine";

const HEALTH_TONE: Record<HealthStatus, string> = {
  NORMAL: "default",
  WARNING: "caution",
  DELAYED: "alarm",
};

export function EditorialProjectCard({
  project,
  index,
  ratio,
}: {
  project: ProjectListItem;
  index: number;
  ratio: string;
}) {
  const plateRef = useRef<HTMLDivElement>(null);
  const health = project.healthOverride ?? project.healthStatus;

  // The "open" bubble follows the pointer inside the plate.
  function handleMove(event: MouseEvent<HTMLDivElement>) {
    const el = plateRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  return (
    <article className="ed-card" style={{ ["--plate-ratio" as string]: ratio }}>
      <Link href={`/projects/${project.id}`} className="flex flex-col">
        <div ref={plateRef} className="ed-card__plate" onMouseMove={handleMove}>
          <SitePlate
            lat={project.lat}
            lng={project.lng}
            health={health}
            progress={project.overallProgress}
            ratio={ratio}
          />
          <span className="ed-card__index">
            現場 {String(index + 1).padStart(2, "0")}
          </span>
          <span className="ed-card__progress">
            {project.overallProgress}
            <span>%</span>
          </span>
          <span className="ed-card__cursor">開啟</span>
        </div>

        <div className="ed-card__body">
          <h3 className="ed-card__name">{project.name}</h3>
          <p className="ed-mono">{project.address}</p>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="ed-tag" data-tone="ink">
              {PHASE_LABEL[project.currentPhase]}
            </span>
            <span className="ed-tag" data-tone={HEALTH_TONE[health]}>
              {HEALTH_LABEL[health]}
            </span>
            {project.clientName && <span className="ed-tag">{project.clientName}</span>}
          </div>

          <PhaseSpine phases={project.phases} currentPhase={project.currentPhase} />
        </div>
      </Link>
    </article>
  );
}
