"use client";

import { useRealtimeStatus } from "./RealtimeProvider";

export function ConnectionStatusDot() {
  const { connected } = useRealtimeStatus();

  return (
    <span className="flex items-center gap-1.5 text-xs text-slate-500">
      <span
        className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-500" : "bg-slate-300"}`}
        aria-hidden
      />
      {connected ? "即時連線中" : "連線中…"}
    </span>
  );
}
