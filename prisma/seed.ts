import { PrismaClient, PhaseStatus, PhaseType, TaskStatus, GeocodeStatus } from "@prisma/client";
import { computePhaseProgress, computeProjectProgress } from "../src/lib/progress";
import { computeProjectHealth } from "../src/lib/health";
import { computeSupportStats } from "../src/lib/support";
import { PHASE_ORDER, PROGRESS_PHASE_ORDER, PHASE_LABEL } from "../src/lib/phases";

const prisma = new PrismaClient();

function daysFromNow(offset: number): Date {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

type PhaseSeed = {
  status: PhaseStatus;
  startOffsetDays: number;
  durationDays: number;
  taskProgressValues: number[]; // progress for each task within this phase
};

type ProjectSeed = {
  name: string;
  clientName: string;
  address: string;
  lat: number;
  lng: number;
  phases: [PhaseSeed, PhaseSeed, PhaseSeed, PhaseSeed];
};

// Each project's 4 phases are laid out back-to-back on a shared timeline
// (offsets relative to "today") so that different projects land in different
// phases / health states purely from their progress vs. planned schedule.
const PROJECTS: ProjectSeed[] = [
  {
    name: "東京本社ビル 空調設備更新",
    clientName: "株式会社サンライズ商事",
    address: "東京都千代田区丸の内1-1-1",
    lat: 35.6812,
    lng: 139.7671,
    phases: [
      { status: "COMPLETED", startOffsetDays: -120, durationDays: 30, taskProgressValues: [100, 100] },
      { status: "COMPLETED", startOffsetDays: -90, durationDays: 40, taskProgressValues: [100, 100] },
      { status: "IN_PROGRESS", startOffsetDays: -50, durationDays: 35, taskProgressValues: [80, 70] },
      { status: "NOT_STARTED", startOffsetDays: -15, durationDays: 60, taskProgressValues: [0] },
    ],
  },
  {
    name: "大阪工場 太陽光発電設置",
    clientName: "関西マニュファクチャリング株式会社",
    address: "大阪府大阪市北区梅田2-2-2",
    lat: 34.7024,
    lng: 135.4959,
    phases: [
      { status: "COMPLETED", startOffsetDays: -100, durationDays: 25, taskProgressValues: [100, 100] },
      { status: "IN_PROGRESS", startOffsetDays: -75, durationDays: 45, taskProgressValues: [55, 40] },
      { status: "NOT_STARTED", startOffsetDays: -30, durationDays: 30, taskProgressValues: [0] },
      { status: "NOT_STARTED", startOffsetDays: 0, durationDays: 90, taskProgressValues: [0] },
    ],
  },
  {
    name: "名古屋物流センター 自動倉庫導入",
    clientName: "中部ロジスティクス株式会社",
    address: "愛知県名古屋市中村区名駅3-3-3",
    lat: 35.1709,
    lng: 136.8815,
    phases: [
      { status: "COMPLETED", startOffsetDays: -150, durationDays: 20, taskProgressValues: [100] },
      { status: "COMPLETED", startOffsetDays: -130, durationDays: 50, taskProgressValues: [100, 100] },
      { status: "IN_PROGRESS", startOffsetDays: -80, durationDays: 40, taskProgressValues: [20, 15] },
      { status: "NOT_STARTED", startOffsetDays: -40, durationDays: 60, taskProgressValues: [0] },
    ],
  },
  {
    name: "福岡データセンター 電源設備増設",
    clientName: "九州クラウドインフラ株式会社",
    address: "福岡県福岡市博多区博多駅前4-4-4",
    lat: 33.5898,
    lng: 130.4207,
    phases: [
      { status: "IN_PROGRESS", startOffsetDays: -20, durationDays: 30, taskProgressValues: [55, 45] },
      { status: "NOT_STARTED", startOffsetDays: 10, durationDays: 45, taskProgressValues: [0] },
      { status: "NOT_STARTED", startOffsetDays: 55, durationDays: 30, taskProgressValues: [0] },
      { status: "NOT_STARTED", startOffsetDays: 85, durationDays: 90, taskProgressValues: [0] },
    ],
  },
  {
    name: "札幌工場 生産ライン監視システム",
    clientName: "北海道フーズ株式会社",
    address: "北海道札幌市中央区北一条西5-5-5",
    lat: 43.0621,
    lng: 141.3544,
    phases: [
      { status: "COMPLETED", startOffsetDays: -80, durationDays: 20, taskProgressValues: [100, 100] },
      { status: "COMPLETED", startOffsetDays: -60, durationDays: 30, taskProgressValues: [100] },
      { status: "COMPLETED", startOffsetDays: -30, durationDays: 20, taskProgressValues: [100, 100] },
      { status: "IN_PROGRESS", startOffsetDays: -10, durationDays: 120, taskProgressValues: [35] },
    ],
  },
  {
    name: "仙台オフィス セキュリティシステム更新",
    clientName: "東北ビジネスサービス株式会社",
    address: "宮城県仙台市青葉区中央1-6-6",
    lat: 38.2682,
    lng: 140.8694,
    phases: [
      { status: "COMPLETED", startOffsetDays: -70, durationDays: 15, taskProgressValues: [100] },
      { status: "IN_PROGRESS", startOffsetDays: -55, durationDays: 25, taskProgressValues: [30, 20] },
      { status: "NOT_STARTED", startOffsetDays: -30, durationDays: 20, taskProgressValues: [0] },
      { status: "NOT_STARTED", startOffsetDays: -10, durationDays: 60, taskProgressValues: [0] },
    ],
  },
  {
    name: "広島造船所 クレーン制御システム刷新",
    clientName: "瀬戸内造船株式会社",
    address: "広島県広島市中区基町7-7-7",
    lat: 34.3963,
    lng: 132.4596,
    phases: [
      { status: "COMPLETED", startOffsetDays: -200, durationDays: 30, taskProgressValues: [100, 100] },
      { status: "COMPLETED", startOffsetDays: -170, durationDays: 60, taskProgressValues: [100] },
      { status: "COMPLETED", startOffsetDays: -110, durationDays: 45, taskProgressValues: [100, 100] },
      { status: "IN_PROGRESS", startOffsetDays: -65, durationDays: 400, taskProgressValues: [60] },
    ],
  },
  {
    name: "横浜港湾施設 温度管理システム導入",
    clientName: "横浜ポートロジスティクス株式会社",
    address: "神奈川県横浜市西区みなとみらい8-8-8",
    lat: 35.4589,
    lng: 139.6380,
    phases: [
      { status: "COMPLETED", startOffsetDays: -60, durationDays: 20, taskProgressValues: [100] },
      { status: "IN_PROGRESS", startOffsetDays: -40, durationDays: 35, taskProgressValues: [90, 85] },
      { status: "NOT_STARTED", startOffsetDays: -5, durationDays: 25, taskProgressValues: [0] },
      { status: "NOT_STARTED", startOffsetDays: 20, durationDays: 60, taskProgressValues: [0] },
    ],
  },
  {
    name: "京都伝統工芸館 展示照明システム更新",
    clientName: "京都文化財団",
    address: "京都府京都市東山区清水9-9-9",
    lat: 34.9949,
    lng: 135.7850,
    phases: [
      { status: "COMPLETED", startOffsetDays: -50, durationDays: 15, taskProgressValues: [100, 100] },
      { status: "COMPLETED", startOffsetDays: -35, durationDays: 20, taskProgressValues: [100] },
      { status: "COMPLETED", startOffsetDays: -15, durationDays: 15, taskProgressValues: [100, 100] },
      { status: "IN_PROGRESS", startOffsetDays: 0, durationDays: 180, taskProgressValues: [100] },
    ],
  },
];

async function main() {
  console.log(`Seeding ${PROJECTS.length} projects...`);

  for (const seed of PROJECTS) {
    const today = new Date();

    const currentPhaseIdx = [...seed.phases].reverse().findIndex((p) => p.status !== "NOT_STARTED");
    const currentPhaseType =
      currentPhaseIdx === -1
        ? PHASE_ORDER[0]
        : PHASE_ORDER[seed.phases.length - 1 - currentPhaseIdx];

    const project = await prisma.project.create({
      data: {
        name: seed.name,
        clientName: seed.clientName,
        address: seed.address,
        lat: seed.lat,
        lng: seed.lng,
        geocodeStatus: GeocodeStatus.SUCCESS,
        currentPhase: currentPhaseType,
      },
    });

    const progressByType = new Map<PhaseType, number>();
    const phasesForHealth: {
      type: PhaseType;
      plannedStart: Date;
      plannedEnd: Date;
      progress: number;
      status: PhaseStatus;
      taskStatuses: TaskStatus[];
    }[] = [];

    for (let i = 0; i < PHASE_ORDER.length; i++) {
      const phaseType = PHASE_ORDER[i];
      const isSupport = phaseType === "SUPPORT";
      const phaseSeed = seed.phases[i];
      const plannedStart = daysFromNow(phaseSeed.startOffsetDays);
      const plannedEnd = daysFromNow(phaseSeed.startOffsetDays + phaseSeed.durationDays);
      const actualStart = phaseSeed.status !== "NOT_STARTED" ? plannedStart : null;
      const actualEnd = phaseSeed.status === "COMPLETED" ? plannedEnd : null;

      const taskCount = phaseSeed.taskProgressValues.length;
      const taskSpanDays = phaseSeed.durationDays / taskCount;

      const tasks = phaseSeed.taskProgressValues.map((progress, idx) => {
        const start = daysFromNow(phaseSeed.startOffsetDays + idx * taskSpanDays);
        const end = daysFromNow(phaseSeed.startOffsetDays + (idx + 1) * taskSpanDays);
        return {
          name: isSupport ? `售後事項 ${idx + 1}` : `${PHASE_LABEL[phaseType]}タスク ${idx + 1}`,
          startDate: start,
          endDate: end,
          progress,
          status:
            progress >= 100
              ? TaskStatus.DONE
              : progress > 0
                ? TaskStatus.IN_PROGRESS
                : TaskStatus.TODO,
          isMilestone: isSupport ? true : idx === taskCount - 1,
          order: idx,
        };
      });

      // SUPPORT tracks pending/resolved issues, not a duration-weighted
      // task-progress average — see lib/support.ts.
      const phaseProgress = isSupport
        ? computeSupportStats(tasks).resolvedPercent
        : computePhaseProgress(tasks.map((t) => ({ startDate: t.startDate, endDate: t.endDate, progress: t.progress })));
      progressByType.set(phaseType, phaseProgress);
      phasesForHealth.push({
        type: phaseType,
        plannedStart,
        plannedEnd,
        progress: phaseProgress,
        status: phaseSeed.status,
        taskStatuses: tasks.map((t) => t.status),
      });

      await prisma.phase.create({
        data: {
          projectId: project.id,
          type: phaseType,
          order: i + 1,
          plannedStart,
          plannedEnd,
          actualStart,
          actualEnd,
          progress: phaseProgress,
          status: phaseSeed.status,
          tasks: { create: tasks },
        },
      });
    }

    const overallProgress = computeProjectProgress(
      PROGRESS_PHASE_ORDER.map((type) => progressByType.get(type) ?? 0)
    );
    const healthStatus = computeProjectHealth(phasesForHealth, today);

    await prisma.project.update({
      where: { id: project.id },
      data: { overallProgress, healthStatus },
    });

    console.log(`  created: ${seed.name} (${currentPhaseType}, ${overallProgress}%, ${healthStatus})`);
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
