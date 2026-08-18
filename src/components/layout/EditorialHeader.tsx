"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRealtimeStatus } from "@/components/realtime/RealtimeProvider";
import { SkinToggle } from "@/components/theme/SkinToggle";

const NAV_ITEMS = [
  { href: "/", label: "專案總覽" },
  { href: "/map", label: "地圖" },
];

export function EditorialHeader({ scrolled }: { scrolled: boolean }) {
  const pathname = usePathname();
  const { connected } = useRealtimeStatus();

  return (
    <header className="ed-header shrink-0" data-scrolled={scrolled}>
      <div className="flex items-center gap-8">
        <Link href="/" className="ed-wordmark">
          ProjectPulse
          <span>JP</span>
        </Link>
        <nav className="ed-nav">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="ed-nav__link"
              data-active={pathname === item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <span className="ed-eyebrow hidden items-center gap-2 md:inline-flex">
          <span className="ed-pulse" data-idle={!connected} aria-hidden />
          {connected ? "即時連線中" : "連線中"}
        </span>
        <SkinToggle />
        {/* on a phone the hero already offers this, so the header stays light */}
        <Link href="/projects/new" className="ed-btn hidden sm:inline-flex">
          <span>新增專案</span>
        </Link>
      </div>
    </header>
  );
}
