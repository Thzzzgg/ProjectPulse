import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { recordHistory } from "@/lib/audit";
import { wouldCreateCycle } from "@/lib/dependency-graph";
import { createDependencySchema } from "@/lib/validation/dependency.schema";
import { jsonError, parseJsonBody } from "@/lib/api-utils";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, createDependencySchema);
  if ("error" in parsed) return parsed.error;
  const { predecessorId, successorId, type, lagDays, changedBy } = parsed.data;

  const [predecessorTask, successorTask] = await Promise.all([
    prisma.task.findUnique({ where: { id: predecessorId }, include: { phase: true } }),
    prisma.task.findUnique({ where: { id: successorId }, include: { phase: true } }),
  ]);
  if (!predecessorTask || !successorTask) return jsonError(404, "找不到任務");
  if (predecessorTask.phase.projectId !== successorTask.phase.projectId) {
    return jsonError(400, "前置任務與後續任務必須屬於同一專案");
  }
  const projectId = predecessorTask.phase.projectId;

  const existingEdges = await prisma.taskDependency.findMany({
    where: { predecessor: { phase: { projectId } } },
    select: { predecessorId: true, successorId: true },
  });
  if (wouldCreateCycle(existingEdges, predecessorId, successorId)) {
    return jsonError(400, "此依賴關係會形成循環相依，請重新選擇任務");
  }

  const existingLink = await prisma.taskDependency.findUnique({
    where: { predecessorId_successorId: { predecessorId, successorId } },
  });
  if (existingLink) {
    return jsonError(409, "此依賴關係已存在");
  }

  const dependency = await prisma.$transaction(async (tx) => {
    const dependency = await tx.taskDependency.create({
      data: { predecessorId, successorId, type, lagDays },
    });
    await recordHistory(tx, {
      projectId,
      entityType: "DEPENDENCY",
      entityId: dependency.id,
      action: "CREATE",
      fieldChanges: { predecessorId: { before: null, after: predecessorId }, successorId: { before: null, after: successorId } },
      changedBy,
    });
    return dependency;
  });

  broadcast(`project:${projectId}`, "dependency:created", dependency);

  return NextResponse.json(dependency, { status: 201 });
}
