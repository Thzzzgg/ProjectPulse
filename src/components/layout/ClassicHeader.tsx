"use client";

import Link from "next/link";
import { HeaderNav } from "@/components/layout/HeaderNav";
import { ConnectionStatusDot } from "@/components/realtime/ConnectionStatusDot";
import { SkinToggle } from "@/components/theme/SkinToggle";

// The original header, kept as-is so the "before" state stays comparable.
export function ClassicHeader() {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          ProjectPulse
        </Link>
        <HeaderNav />
      </div>
      <div className="flex items-center gap-4">
        <Link
          href="/projects/new"
          className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          + 新增專案
        </Link>
        <ConnectionStatusDot />
        <SkinToggle />
      </div>
    </header>
  );
}
