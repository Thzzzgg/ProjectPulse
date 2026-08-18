import type { HealthStatus, PhaseType } from "@prisma/client";

export const HEALTH_LABEL: Record<HealthStatus, string> = {
  NORMAL: "正常",
  WARNING: "警告",
  DELAYED: "延遲",
};

export const HEALTH_COLOR: Record<HealthStatus, string> = {
  NORMAL: "#16a34a",
  WARNING: "#d97706",
  DELAYED: "#dc2626",
};

export const HEALTH_BADGE_CLASS: Record<HealthStatus, string> = {
  NORMAL: "bg-emerald-100 text-emerald-800 border-emerald-300",
  WARNING: "bg-amber-100 text-amber-800 border-amber-300",
  DELAYED: "bg-red-100 text-red-800 border-red-300",
};

// Editorial skin marks phases with the first character of their Chinese name
// instead of an emoji — it stays legible at 12px and matches the ink palette.
export const PHASE_GLYPH: Record<PhaseType, string> = {
  SALES: "銷",
  DELIVERY: "交",
  COMMISSIONING: "調",
  SUPPORT: "售",
};

export const PHASE_ICON: Record<PhaseType, string> = {
  SALES: "💼",
  DELIVERY: "🚚",
  COMMISSIONING: "🔧",
  SUPPORT: "🛟",
};

export { PHASE_ORDER, PHASE_LABEL } from "@/lib/phases";
