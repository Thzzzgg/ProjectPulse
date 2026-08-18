"use client";

import { ViewMode } from "gantt-task-react";
import { useSkin } from "@/components/theme/SkinProvider";

const VIEW_MODES: { mode: ViewMode; label: string }[] = [
  { mode: ViewMode.Day, label: "日" },
  { mode: ViewMode.Week, label: "週" },
  { mode: ViewMode.Month, label: "月" },
];

export function GanttToolbar({
  viewMode,
  onViewModeChange,
}: {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}) {
  const { isEditorial } = useSkin();

  if (isEditorial) {
    return (
      <div className="ed-switch" role="group" aria-label="時間刻度">
        {VIEW_MODES.map(({ mode, label }) => (
          <button
            key={mode}
            type="button"
            onClick={() => onViewModeChange(mode)}
            aria-pressed={viewMode === mode}
            className="ed-switch__option"
            data-active={viewMode === mode}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {VIEW_MODES.map(({ mode, label }) => (
        <button
          key={mode}
          type="button"
          onClick={() => onViewModeChange(mode)}
          className={`rounded-md border px-3 py-1 text-sm ${
            viewMode === mode
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
