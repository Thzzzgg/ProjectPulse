import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { broadcast } from "@/lib/socket";
import { recordHistory } from "@/lib/audit";
import { geocodeAddress } from "@/lib/geocoding";
import { PHASE_ORDER } from "@/lib/phases";
import { createProjectSchema } from "@/lib/validation/project.schema";
import { parseJsonBody } from "@/lib/api-utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phase = searchParams.get("phase");
  const health = searchParams.get("health");
  const includeArchived = searchParams.get("includeArchived") === "true";

  const projects = await prisma.project.findMany({
    where: {
      isArchived: includeArchived ? undefined : false,
      ...(phase ? { currentPhase: phase as never } : {}),
      ...(health ? { healthStatus: health as never } : {}),
    },
    orderBy: { name: "asc" },
    // Phases (no tasks) are cheap — 4 rows/project — and let the homepage
    // portfolio Gantt render each project's phase timeline without an N+1
    // fetch per project.
    include: { phases: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json(projects);
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, createProjectSchema);
  if ("error" in parsed) return parsed.error;
  const { name, clientName, address, changedBy } = parsed.data;

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        name,
        clientName,
        address,
        phases: {
          create: PHASE_ORDER.map((type, idx) => ({
            type,
            order: idx + 1,
          })),
        },
      },
    });

    await recordHistory(tx, {
      projectId: created.id,
      entityType: "PROJECT",
      entityId: created.id,
      action: "CREATE",
      fieldChanges: { name: { before: null, after: name }, address: { before: null, after: address } },
      changedBy,
    });

    return created;
  });

  // Geocode after the transaction commits — it's an external HTTP call and
  // shouldn't hold the DB transaction open. Failure here is non-fatal: the
  // project is created with geocodeStatus=FAILED and the UI offers a manual
  // lat/lng fallback.
  let finalProject = project;
  try {
    const geocoded = await geocodeAddress(address);
    finalProject = await prisma.project.update({
      where: { id: project.id },
      data: geocoded
        ? { lat: geocoded.lat, lng: geocoded.lng, geocodeStatus: "SUCCESS" }
        : { geocodeStatus: "FAILED" },
    });
  } catch (err) {
    console.error("Geocoding failed for new project", project.id, err);
    finalProject = await prisma.project.update({
      where: { id: project.id },
      data: { geocodeStatus: "FAILED" },
    });
  }

  broadcast("projects:overview", "project:created", finalProject);

  return NextResponse.json(finalProject, { status: 201 });
}
