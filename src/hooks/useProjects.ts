"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { ProjectListItem } from "@/lib/types";

export function projectsQueryKey() {
  return ["projects"] as const;
}

export function useProjects() {
  return useQuery({
    queryKey: projectsQueryKey(),
    queryFn: () => apiFetch<ProjectListItem[]>("/api/projects"),
  });
}
