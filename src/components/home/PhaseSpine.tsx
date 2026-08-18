import type { Phase, PhaseType } from "@prisma/client";
import { PHASE_LABEL, PHASE_ORDER } from "@/lib/ui";

// The four phases are a fixed sequence every project walks through, so they are
// drawn as a measuring rule: filled ticks behind you, a vermilion plumb marker
// on the stage you are standing in.
export function PhaseSpine({
  phases,
  currentPhase,
}: {
  phases: Phase[];
  currentPhase: PhaseType;
}) {
  const byType = new Map(phases.map((phase) => [phase.type, phase]));
  const currentIndex = PHASE_ORDER.indexOf(currentPhase);

  return (
    <ol className="ed-spine">
      {PHASE_ORDER.map((type, index) => {
        const phase = byType.get(type);
        const state =
          index === currentIndex ? "current" : index < currentIndex ? "done" : "todo";
        return (
          <li key={type} className="ed-spine__seg" data-state={state}>
            {PHASE_LABEL[type]}
            {type !== "SUPPORT" && <> {phase?.progress ?? 0}</>}
          </li>
        );
      })}
    </ol>
  );
}
