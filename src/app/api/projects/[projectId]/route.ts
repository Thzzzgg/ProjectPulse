import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { diffFields, recordHistory } from "@/lib/audit";
import { geocodeAddress } from "@/lib/geocoding";
import { updateProjectSchema } from "@/lib/validation/project.schema";
import { jsonError, parseJsonBody } from "@/lib/api-utils";

type RouteParams = { params: Promise<{ projectId: string }> };

async function loadProjectDetail(projectId: string) {
  return prisma.project.findUnique({
    where: { id: projectId },
    include: {
      phases: {
        orderBy: { order: "asc" },
        include: {
          tasks: {
            orderBy: { order: "asc" },
            include: { predecessorLinks: true, successorLinks: true },
          },
        },
      },
    },
  });
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { projectId } = await params;
  const project = await loadProjectDetail(projectId);
  if (!project) return jsonError(404, "找不到專案");
  return NextResponse.json(project);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const { projectId } = await params;
  const parsed = await parseJsonBody(request, updateProjectSchema);
  if ("error" in parsed) return parsed.error;
  const { version, changedBy, ...fields } = parsed.data;

  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) return jsonError(404, "找不到專案");

  const addressChanged = fields.address !== undefined && fields.address !== existing.address;

  const { count } = await prisma.project.updateMany({
    where: { id: projectId, version },
    data: {
      ...fields,
      ...(addressChanged ? { geocodeStatus: "PENDING", lat: null, lng: null } : {}),
      version: { increment: 1 },
    },
  });

  if (count === 0) {
    const latest = await loadProjectDetail(projectId);
    return jsonError(409, "此專案已被其他使用者更新，請重新載入最新資料", { latest });
  }

  let updated = await prisma.project.findUniqueOrThrow({ where: { id: projectId } });

  if (addressChanged) {
    try {
      const geocoded = await geocodeAddress(updated.address);
      updated = await prisma.project.update({
        where: { id: projectId },
        data: geocoded
          ? { lat: geocoded.lat, lng: geocoded.lng, geocodeStatus: "SUCCESS" }
          : { geocodeStatus: "FAILED" },
      });
    } catch (err) {
      console.error("Geocoding failed on address update", projectId, err);
      updated = await prisma.project.update({
        where: { id: projectId },
        data: { geocodeStatus: "FAILED" },
      });
    }
  }

  await prisma.$transaction(async (tx) => {
    const changes = diffFields(existing, updated, [
      "name",
      "clientName",
      "address",
      "healthOverride",
      "isArchived",
    ]);
    await recordHistory(tx, {
      projectId,
      entityType: "PROJECT",
      entityId: projectId,
      action: "UPDATE",
      fieldChanges: changes,
      changedBy,
    });
  });

  broadcast("projects:overview", "project:updated", updated);
  broadcast(`project:${projectId}`, "project:updated", updated);

  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const { projectId } = await params;
  const body = await request.json().catch(() => ({}));
  const version = typeof body?.version === "number" ? body.version : undefined;
  const changedBy = typeof body?.changedBy === "string" ? body.changedBy : undefined;

  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) return jsonError(404, "找不到專案");
  if (version === undefined) return jsonError(400, "缺少 version 欄位");

  const { count } = await prisma.project.updateMany({
    where: { id: projectId, version },
    data: { isArchived: true, version: { increment: 1 } },
  });

  if (count === 0) {
    const latest = await loadProjectDetail(projectId);
    return jsonError(409, "此專案已被其他使用者更新，請重新載入最新資料", { latest });
  }

  await prisma.$transaction(async (tx) => {
    await recordHistory(tx, {
      projectId,
      entityType: "PROJECT",
      entityId: projectId,
      action: "DELETE",
      fieldChanges: { isArchived: { before: false, after: true } },
      changedBy,
    });
  });

  broadcast("projects:overview", "project:archived", { id: projectId });

  return NextResponse.json({ success: true });
}
