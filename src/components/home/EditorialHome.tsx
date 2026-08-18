"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo } from "react";
import type { HealthStatus } from "@prisma/client";
import { useProjects } from "@/hooks/useProjects";
import { useProjectsOverviewRealtime } from "@/hooks/useProjectsOverviewRealtime";
import { PHASE_LABEL, PHASE_ORDER } from "@/lib/ui";
import type { ProjectListItem } from "@/lib/types";
import { Reveal } from "@/components/motion/Reveal";
import { EditorialProjectCard } from "./EditorialProjectCard";

const PortfolioGanttChart = dynamic(
  () => import("@/components/gantt/PortfolioGanttChart").then((mod) => mod.PortfolioGanttChart),
  {
    ssr: false,
    loading: () => <p className="ed-mono py-16 text-center">讀取時間軸中</p>,
  }
);

// Cards are laid out on a 12-column grid in a 7 / 5 · 5 / 7 · 4 / 4 / 4 rhythm,
// so the grid never settles into a uniform tile wall.
const SPANS = [7, 5, 5, 7, 4, 4, 4];
const COL_CLASS: Record<number, string> = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  7: "lg:col-span-7",
};
const RATIO: Record<number, string> = {
  4: "3 / 4",
  5: "4 / 3",
  7: "16 / 10",
};

const HEALTH_RANK: Record<HealthStatus, number> = { DELAYED: 0, WARNING: 1, NORMAL: 2 };
const CN_DIGITS = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

function toChineseNumber(value: number): string {
  if (value < 0 || value > 99) return String(value);
  if (value < 10) return CN_DIGITS[value];
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return `${tens > 1 ? CN_DIGITS[tens] : ""}十${ones ? CN_DIGITS[ones] : ""}`;
}

export function EditorialHome() {
  const { data: projects, isLoading, isError } = useProjects();
  useProjectsOverviewRealtime();

  const ordered = useMemo(() => sortByAttention(projects ?? []), [projects]);

  const counts = useMemo(() => {
    const health = { NORMAL: 0, WARNING: 0, DELAYED: 0 } as Record<HealthStatus, number>;
    const phase = new Map(PHASE_ORDER.map((type) => [type, 0]));
    for (const project of ordered) {
      health[project.healthOverride ?? project.healthStatus] += 1;
      phase.set(project.currentPhase, (phase.get(project.currentPhase) ?? 0) + 1);
    }
    return { health, phase };
  }, [ordered]);

  const total = ordered.length;

  return (
    <div className="ed-enter pb-24">
      {/* ---------- hero ---------- */}
      <section className="ed-container pt-10 md:pt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--ink)] pt-4">
          <p className="ed-eyebrow ed-eyebrow--ink">專案總覽 / Portfolio</p>
          <p className="ed-eyebrow">
            {counts.health.DELAYED} 延遲 · {counts.health.WARNING} 警告 · {total} 個專案
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
          <h1 className="ed-display lg:col-span-8">
            {toChineseNumber(total)}個現場，
            <br />
            四個階段，
            <br />
            <em>一條時間軸</em>
          </h1>

          <div className="flex flex-col gap-5 lg:col-span-4 lg:pb-3">
            <p className="ed-lede">
              每個專案從銷售走到售後。這裡看得到現在卡在哪一段、哪一個現場需要先處理。
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/map" className="ed-btn ed-btn--ghost">
                <span>看地圖分布</span>
              </Link>
              <Link href="/projects/new" className="ed-btn">
                <span>新增專案</span>
              </Link>
            </div>
          </div>
        </div>

        {/* phase distribution — where the whole portfolio currently sits */}
        <div className="ed-dist mt-14">
          {PHASE_ORDER.map((type) => {
            const count = counts.phase.get(type) ?? 0;
            return (
              <div
                key={type}
                className="ed-dist__seg"
                style={{ flex: `${count + 0.35} 1 0%` }}
              >
                <p className="ed-eyebrow mb-3">{PHASE_LABEL[type]}</p>
                <p className="ed-dist__count">{String(count).padStart(2, "0")}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- live ticker ---------- */}
      {total > 0 && (
        <div className="ed-ticker mt-14">
          {[0, 1].map((copy) => (
            <div key={copy} className="ed-ticker__track" aria-hidden={copy === 1}>
              {ordered.map((project) => {
                const health = project.healthOverride ?? project.healthStatus;
                return (
                  <span key={project.id} className="ed-ticker__item">
                    {health !== "NORMAL" && (
                      <span
                        className="ed-pulse"
                        data-idle={health === "WARNING"}
                        aria-hidden
                      />
                    )}
                    {project.name}
                    <span className="text-[var(--ink-3)]">
                      {PHASE_LABEL[project.currentPhase]} {project.overallProgress}%
                    </span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* ---------- cards ---------- */}
      <section className="ed-container mt-[var(--section-y)]">
        <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--ink)] pt-4">
          <p className="ed-eyebrow ed-eyebrow--ink">現場一覽 / Sites</p>
          <p className="ed-eyebrow">排序：延遲 → 警告 → 正常</p>
        </div>

        {isLoading && <p className="ed-mono py-16">讀取專案中</p>}
        {isError && (
          <div className="ed-panel border-[var(--alarm)] p-6">
            <p className="ed-mono text-[var(--alarm-ink)]">
              讀不到專案清單。重新整理頁面再試一次。
            </p>
          </div>
        )}
        {!isLoading && !isError && total === 0 && (
          <div className="ed-panel flex flex-col items-start gap-4 p-10">
            <p className="ed-title">還沒有專案</p>
            <p className="ed-lede">建立第一個專案，系統會自動產生四個階段與地圖座標。</p>
            <Link href="/projects/new" className="ed-btn">
              <span>新增專案</span>
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-12">
          {ordered.map((project, index) => {
            const span = SPANS[index % SPANS.length];
            return (
              <Reveal
                key={project.id}
                delay={(index % 3) * 90}
                className={`sm:col-span-1 ${COL_CLASS[span]}`}
              >
                <EditorialProjectCard project={project} index={index} ratio={RATIO[span]} />
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ---------- timeline ---------- */}
      {total > 0 && (
        <section className="ed-container mt-[var(--section-y)]">
          <Reveal>
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--ink)] pt-4">
              <p className="ed-eyebrow ed-eyebrow--ink">時間軸 / Timeline</p>
              <p className="ed-eyebrow">點列展開階段 · 雙擊前往專案</p>
            </div>
            <h2 className="ed-title mb-8 max-w-[16ch]">全部專案排在同一條時間軸上</h2>
            <PortfolioGanttChart projects={ordered} />
          </Reveal>
        </section>
      )}

      <footer className="ed-container mt-[var(--section-y)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ink)] pt-4">
          <p className="ed-eyebrow ed-eyebrow--ink">ProjectPulse</p>
          <p className="ed-eyebrow">內部工具 · 任何人的修改都會即時同步</p>
        </div>
      </footer>
    </div>
  );
}

// Whatever needs attention first, gets the biggest slot in the grid.
function sortByAttention(projects: ProjectListItem[]): ProjectListItem[] {
  return [...projects].sort((a, b) => {
    const rank =
      HEALTH_RANK[a.healthOverride ?? a.healthStatus] -
      HEALTH_RANK[b.healthOverride ?? b.healthStatus];
    if (rank !== 0) return rank;
    return a.overallProgress - b.overallProgress;
  });
}
