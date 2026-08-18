"use client";

import type { PhaseType } from "@prisma/client";
import { PHASE_ICON, PHASE_LABEL, PHASE_ORDER } from "@/lib/ui";
import { computeSupportStats } from "@/lib/support";
import { useSkin } from "@/components/theme/SkinProvider";
import type { PhaseWithTasks } from "@/lib/types";

const STATUS_STYLE: Record<string, string> = {
  COMPLETED: "bg-emerald-600 text-white border-emerald-600",
  IN_PROGRESS: "bg-blue-600 text-white border-blue-600",
  ON_HOLD: "bg-amber-500 text-white border-amber-500",
  NOT_STARTED: "bg-white text-slate-400 border-slate-300",
};

function phaseValue(phase: PhaseWithTasks | undefined, type: PhaseType): string {
  if (type === "SUPPORT") {
    if (!phase || phase.status === "NOT_STARTED") return "尚未開始";
    const { pending } = computeSupportStats(phase.tasks);
    return pending > 0 ? `${pending} 個待處理` : "無待處理事項";
  }
  return `${phase?.progress ?? 0}%`;
}

export function PhaseStepper({
  phases,
  currentPhase,
}: {
  phases: PhaseWithTasks[];
  currentPhase: PhaseType;
}) {
  const { isEditorial } = useSkin();
  const byType = new Map(phases.map((p) => [p.type, p]));
  const currentIndex = PHASE_ORDER.indexOf(currentPhase);

  if (isEditorial) {
    return (
      <ol className="ed-spine">
        {PHASE_ORDER.map((type, index) => {
          const phase = byType.get(type);
          const state =
            index === currentIndex ? "current" : index < currentIndex ? "done" : "todo";
          return (
            <li
              key={type}
              className="ed-spine__seg flex flex-col gap-2 pb-1"
              data-state={state}
            >
              <span>{PHASE_LABEL[type]}</span>
              <span className="ed-spine__value">{phaseValue(phase, type)}</span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className="flex items-stretch gap-2">
      {PHASE_ORDER.map((type, idx) => {
        const phase = byType.get(type);
        const isCurrent = type === currentPhase;
        return (
          <li key={type} className="flex flex-1 items-center gap-2">
            <div
              className={`flex flex-1 flex-col gap-1 rounded-lg border-2 px-3 py-2 ${
                phase ? STATUS_STYLE[phase.status] : STATUS_STYLE.NOT_STARTED
              } ${isCurrent ? "ring-2 ring-offset-2 ring-slate-900" : ""}`}
            >
              <span className="text-xs opacity-90">
                {PHASE_ICON[type]} {PHASE_LABEL[type]}
              </span>
              <span className="text-sm font-semibold">{phaseValue(phase, type)}</span>
            </div>
            {idx < PHASE_ORDER.length - 1 && <span className="text-slate-300">→</span>}
          </li>
        );
      })}
    </ol>
  );
}
