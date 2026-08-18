"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { ProjectDetail } from "@/lib/types";

export function projectDetailQueryKey(projectId: string) {
  return ["project", projectId] as const;
}

export function useProjectDetail(projectId: string) {
  return useQuery({
    queryKey: projectDetailQueryKey(projectId),
    queryFn: () => apiFetch<ProjectDetail>(`/api/projects/${projectId}`),
    enabled: Boolean(projectId),
  });
}
