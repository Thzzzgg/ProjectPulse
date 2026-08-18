import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { recordHistory } from "@/lib/audit";
import { jsonError } from "@/lib/api-utils";

type RouteParams = { params: Promise<{ dependencyId: string }> };

export async function DELETE(request: Request, { params }: RouteParams) {
  const { dependencyId } = await params;
  const body = await request.json().catch(() => ({}));
  const changedBy = typeof body?.changedBy === "string" ? body.changedBy : undefined;

  const existing = await prisma.taskDependency.findUnique({
    where: { id: dependencyId },
    include: { predecessor: { include: { phase: true } } },
  });
  if (!existing) return jsonError(404, "找不到依賴關係");
  const projectId = existing.predecessor.phase.projectId;

  await prisma.$transaction(async (tx) => {
    await tx.taskDependency.delete({ where: { id: dependencyId } });
    await recordHistory(tx, {
      projectId,
      entityType: "DEPENDENCY",
      entityId: dependencyId,
      action: "DELETE",
      fieldChanges: {
        predecessorId: { before: existing.predecessorId, after: null },
        successorId: { before: existing.successorId, after: null },
      },
      changedBy,
    });
  });

  broadcast(`project:${projectId}`, "dependency:deleted", { id: dependencyId });

  return NextResponse.json({ success: true });
}
