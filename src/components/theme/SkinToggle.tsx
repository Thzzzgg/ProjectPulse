"use client";

import { SKIN_LABEL, type Skin } from "@/lib/skin";
import { useSkin } from "./SkinProvider";

const OPTIONS: Skin[] = ["classic", "editorial"];

// Lets anyone flip between the original dashboard and the redesign to compare
// them side by side. Kept in the header on every page.
export function SkinToggle() {
  const { skin, setSkin, isEditorial } = useSkin();

  if (!isEditorial) {
    return (
      <div className="flex items-center gap-1 rounded border border-slate-200 p-0.5">
        {OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setSkin(option)}
            aria-pressed={skin === option}
            className={`rounded px-2 py-1 text-xs font-medium ${
              skin === option ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
            }`}
          >
            {SKIN_LABEL[option]}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="ed-switch" role="group" aria-label="介面版本">
      {OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setSkin(option)}
          aria-pressed={skin === option}
          className="ed-switch__option"
          data-active={skin === option}
        >
          {SKIN_LABEL[option]}
        </button>
      ))}
    </div>
  );
}
