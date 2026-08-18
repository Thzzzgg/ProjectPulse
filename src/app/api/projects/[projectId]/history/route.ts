import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteParams = { params: Promise<{ projectId: string }> };

const DEFAULT_PAGE_SIZE = 20;

export async function GET(request: Request, { params }: RouteParams) {
  const { projectId } = await params;
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const pageSize = Math.min(100, Number(searchParams.get("pageSize")) || DEFAULT_PAGE_SIZE);

  const entries = await prisma.projectHistory.findMany({
    where: { projectId },
    orderBy: { changedAt: "desc" },
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = entries.length > pageSize;
  const page = hasMore ? entries.slice(0, pageSize) : entries;

  return NextResponse.json({
    entries: page,
    nextCursor: hasMore ? page[page.length - 1].id : null,
  });
}
