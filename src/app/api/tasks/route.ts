import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { recordHistory } from "@/lib/audit";
import { recomputeProjectAggregates } from "@/lib/aggregates";
import { createTaskSchema } from "@/lib/validation/task.schema";
import { jsonError, parseJsonBody } from "@/lib/api-utils";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, createTaskSchema);
  if ("error" in parsed) return parsed.error;
  const { phaseId, changedBy, startDate, endDate, ...rest } = parsed.data;

  const phase = await prisma.phase.findUnique({ where: { id: phaseId } });
  if (!phase) return jsonError(404, "找不到階段");

  if (new Date(endDate) < new Date(startDate)) {
    return jsonError(400, "結束日期不可早於開始日期");
  }

  const { task, project } = await prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        phaseId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        ...rest,
      },
    });

    await recordHistory(tx, {
      projectId: phase.projectId,
      entityType: "TASK",
      entityId: task.id,
      action: "CREATE",
      fieldChanges: { name: { before: null, after: task.name } },
      changedBy,
    });

    await recomputeProjectAggregates(tx, phase.projectId);
    const project = await tx.project.findUniqueOrThrow({ where: { id: phase.projectId } });

    return { task, project };
  });

  broadcast(`project:${phase.projectId}`, "task:created", task);
  broadcast(`project:${phase.projectId}`, "project:updated", project);
  broadcast("projects:overview", "project:updated", project);

  return NextResponse.json(task, { status: 201 });
}
