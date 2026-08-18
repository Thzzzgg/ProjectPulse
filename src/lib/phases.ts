import type { PhaseType } from "@prisma/client";

export const PHASE_ORDER: PhaseType[] = ["SALES", "DELIVERY", "COMMISSIONING", "SUPPORT"];

// SUPPORT is open-ended (issue/event driven, "有事才有狀態") rather than a
// scheduled, completable phase — it does not contribute a "% progress" to
// the project. Overall project progress is the average of these three only.
export const PROGRESS_PHASE_ORDER: PhaseType[] = ["SALES", "DELIVERY", "COMMISSIONING"];

export const PHASE_LABEL: Record<PhaseType, string> = {
  SALES: "銷售",
  DELIVERY: "交付",
  COMMISSIONING: "調試",
  SUPPORT: "售後",
};
