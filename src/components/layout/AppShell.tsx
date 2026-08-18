"use client";

import { useEffect, useRef, useState } from "react";
import { useSkin } from "@/components/theme/SkinProvider";
import { ClassicHeader } from "./ClassicHeader";
import { EditorialHeader } from "./EditorialHeader";

// One shell for both skins: a fixed header plus a single scrolling <main>, so
// full-height pages (the map) keep working in either design.
export function AppShell({ children }: { children: React.ReactNode }) {
  const { isEditorial } = useSkin();
  const mainRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 12);
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={
        isEditorial
          ? "ed-shell flex h-screen flex-col"
          : "flex h-screen flex-col bg-slate-50 text-slate-900"
      }
    >
      {isEditorial ? <EditorialHeader scrolled={scrolled} /> : <ClassicHeader />}
      <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
