"use client";

import { useSkin } from "./SkinProvider";

// Shared class strings for the panels that appear on the project detail page.
// Keeps the classic markup byte-for-byte while letting the editorial skin swap
// rounded slate cards for drawing-sheet panels.
export function useSurface() {
  const { skin, isEditorial } = useSkin();

  return {
    skin,
    isEditorial,
    panel: isEditorial
      ? "ed-panel p-6"
      : "rounded-xl border border-slate-200 bg-white p-4",
    heading: isEditorial ? "ed-title mb-6 text-[1.5rem]" : "mb-3 font-medium",
    muted: isEditorial ? "ed-mono" : "text-sm text-slate-400",
    subtle: isEditorial ? "ed-mono" : "text-sm text-slate-500",
    danger: isEditorial ? "ed-mono text-[var(--alarm-ink)]" : "text-sm text-red-600",
    label: isEditorial ? "ed-eyebrow" : "text-xs text-slate-500",
    input: isEditorial ? "ed-input" : "rounded border border-slate-300 px-3 py-1.5 text-sm",
    btn: isEditorial
      ? "ed-btn"
      : "rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50",
    btnGhost: isEditorial
      ? "ed-btn ed-btn--ghost"
      : "rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50",
    row: isEditorial
      ? "flex items-center justify-between gap-3 border-b border-[var(--rule-soft)] py-2.5"
      : "flex items-center justify-between gap-2 rounded bg-slate-50 px-3 py-2 text-sm",
  };
}
