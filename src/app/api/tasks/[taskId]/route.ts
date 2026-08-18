import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { diffFields, recordHistory } from "@/lib/audit";
import { recomputeProjectAggregates } from "@/lib/aggregates";
import { updateTaskSchema } from "@/lib/validation/task.schema";
import { jsonError, parseJsonBody } from "@/lib/api-utils";

type RouteParams = { params: Promise<{ taskId: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const { taskId } = await params;
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { predecessorLinks: true, successorLinks: true },
  });
  if (!task) return jsonError(404, "找不到任務");
  return NextResponse.json(task);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const { taskId } = await params;
  const parsed = await parseJsonBody(request, updateTaskSchema);
  if ("error" in parsed) return parsed.error;
  const { version, changedBy, startDate, endDate, ...rest } = parsed.data;

  const existing = await prisma.task.findUnique({ where: { id: taskId } });
  if (!existing) return jsonError(404, "找不到任務");

  const nextStart = startDate ? new Date(startDate) : existing.startDate;
  const nextEnd = endDate ? new Date(endDate) : existing.endDate;
  if (nextEnd < nextStart) {
    return jsonError(400, "結束日期不可早於開始日期");
  }

  const { count } = await prisma.task.updateMany({
    where: { id: taskId, version },
    data: {
      ...rest,
      ...(startDate ? { startDate: nextStart } : {}),
      ...(endDate ? { endDate: nextEnd } : {}),
      version: { increment: 1 },
    },
  });

  if (count === 0) {
    const latest = await prisma.task.findUnique({
      where: { id: taskId },
      include: { predecessorLinks: true, successorLinks: true },
    });
    return jsonError(409, "此任務已被其他使用者更新，請重新載入最新資料", { latest });
  }

  const { task, project } = await prisma.$transaction(async (tx) => {
    const task = await tx.task.findUniqueOrThrow({
      where: { id: taskId },
      include: { predecessorLinks: true, successorLinks: true },
    });
    const phase = await tx.phase.findUniqueOrThrow({ where: { id: existing.phaseId } });

    const changes = diffFields(existing, task, [
      "name",
      "description",
      "assignee",
      "startDate",
      "endDate",
      "progress",
      "status",
      "isMilestone",
      "order",
    ]);
    await recordHistory(tx, {
      projectId: phase.projectId,
      entityType: "TASK",
      entityId: taskId,
      action: "UPDATE",
      fieldChanges: changes,
      changedBy,
    });

    await recomputeProjectAggregates(tx, phase.projectId);
    const project = await tx.project.findUniqueOrThrow({ where: { id: phase.projectId } });

    return { task, project };
  });

  broadcast(`project:${project.id}`, "task:updated", task);
  broadcast(`project:${project.id}`, "project:updated", project);
  broadcast("projects:overview", "project:updated", project);

  return NextResponse.json(task);
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const { taskId } = await params;
  const body = await request.json().catch(() => ({}));
  const version = typeof body?.version === "number" ? body.version : undefined;
  const changedBy = typeof body?.changedBy === "string" ? body.changedBy : undefined;

  const existing = await prisma.task.findUnique({ where: { id: taskId } });
  if (!existing) return jsonError(404, "找不到任務");
  if (version === undefined) return jsonError(400, "缺少 version 欄位");

  const phase = await prisma.phase.findUniqueOrThrow({ where: { id: existing.phaseId } });

  const project = await prisma.$transaction(async (tx) => {
    const { count } = await tx.task.deleteMany({ where: { id: taskId, version } });
    if (count === 0) {
      return null;
    }
    await recordHistory(tx, {
      projectId: phase.projectId,
      entityType: "TASK",
      entityId: taskId,
      action: "DELETE",
      fieldChanges: { name: { before: existing.name, after: null } },
      changedBy,
    });
    await recomputeProjectAggregates(tx, phase.projectId);
    return tx.project.findUniqueOrThrow({ where: { id: phase.projectId } });
  });

  if (project === null) {
    const latest = await prisma.task.findUnique({ where: { id: taskId } });
    return jsonError(409, "此任務已被其他使用者更新，請重新載入最新資料", { latest });
  }

  broadcast(`project:${phase.projectId}`, "task:deleted", { id: taskId });
  broadcast(`project:${phase.projectId}`, "project:updated", project);
  broadcast("projects:overview", "project:updated", project);

  return NextResponse.json({ success: true });
}
