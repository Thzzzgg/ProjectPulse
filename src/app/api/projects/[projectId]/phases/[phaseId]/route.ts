import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { diffFields, recordHistory } from "@/lib/audit";
import { recomputeProjectAggregates } from "@/lib/aggregates";
import { updatePhaseSchema } from "@/lib/validation/project.schema";
import { jsonError, parseJsonBody } from "@/lib/api-utils";

type RouteParams = { params: Promise<{ projectId: string; phaseId: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { projectId, phaseId } = await params;
  const parsed = await parseJsonBody(request, updatePhaseSchema);
  if ("error" in parsed) return parsed.error;
  const { version, changedBy, plannedStart, plannedEnd, actualStart, actualEnd, status } = parsed.data;

  const existing = await prisma.phase.findUnique({ where: { id: phaseId } });
  if (!existing || existing.projectId !== projectId) return jsonError(404, "找不到階段");

  const { count } = await prisma.phase.updateMany({
    where: { id: phaseId, version },
    data: {
      ...(plannedStart !== undefined ? { plannedStart: plannedStart ? new Date(plannedStart) : null } : {}),
      ...(plannedEnd !== undefined ? { plannedEnd: plannedEnd ? new Date(plannedEnd) : null } : {}),
      ...(actualStart !== undefined ? { actualStart: actualStart ? new Date(actualStart) : null } : {}),
      ...(actualEnd !== undefined ? { actualEnd: actualEnd ? new Date(actualEnd) : null } : {}),
      ...(status !== undefined ? { status } : {}),
      version: { increment: 1 },
    },
  });

  if (count === 0) {
    const latest = await prisma.phase.findUnique({ where: { id: phaseId } });
    return jsonError(409, "此階段已被其他使用者更新，請重新載入最新資料", { latest });
  }

  const { project, updatedPhase } = await prisma.$transaction(async (tx) => {
    const updatedPhase = await tx.phase.findUniqueOrThrow({ where: { id: phaseId } });

    const changes = diffFields(existing, updatedPhase, [
      "plannedStart",
      "plannedEnd",
      "actualStart",
      "actualEnd",
      "status",
    ]);
    await recordHistory(tx, {
      projectId,
      entityType: "PHASE",
      entityId: phaseId,
      action: "UPDATE",
      fieldChanges: changes,
      changedBy,
    });

    await recomputeProjectAggregates(tx, projectId);
    const project = await tx.project.findUniqueOrThrow({ where: { id: projectId } });

    return { project, updatedPhase };
  });

  broadcast(`project:${projectId}`, "phase:updated", updatedPhase);
  broadcast(`project:${projectId}`, "project:updated", project);
  broadcast("projects:overview", "project:updated", project);

  return NextResponse.json(updatedPhase);
}
