"use client";

import type { HealthStatus } from "@prisma/client";
import { HEALTH_BADGE_CLASS, HEALTH_LABEL } from "@/lib/ui";
import { useSkin } from "@/components/theme/SkinProvider";

const HEALTH_TONE: Record<HealthStatus, string> = {
  NORMAL: "default",
  WARNING: "caution",
  DELAYED: "alarm",
};

export function ProjectHealthBadge({ status }: { status: HealthStatus }) {
  const { isEditorial } = useSkin();

  if (isEditorial) {
    return (
      <span className="ed-tag" data-tone={HEALTH_TONE[status]}>
        {HEALTH_LABEL[status]}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${HEALTH_BADGE_CLASS[status]}`}
    >
      {HEALTH_LABEL[status]}
    </span>
  );
}
