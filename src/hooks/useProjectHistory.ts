"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { HistoryEntry } from "@/lib/types";

type HistoryPage = { entries: HistoryEntry[]; nextCursor: string | null };

export function projectHistoryQueryKey(projectId: string) {
  return ["project-history", projectId] as const;
}

export function useProjectHistory(projectId: string) {
  return useInfiniteQuery({
    queryKey: projectHistoryQueryKey(projectId),
    queryFn: ({ pageParam }: { pageParam: string | null }) =>
      apiFetch<HistoryPage>(
        `/api/projects/${projectId}/history${pageParam ? `?cursor=${pageParam}` : ""}`
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(projectId),
  });
}
