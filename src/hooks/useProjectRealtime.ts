"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/socket-client";
import { projectDetailQueryKey } from "@/hooks/useProjectDetail";
import { projectsQueryKey } from "@/hooks/useProjects";
import { projectHistoryQueryKey } from "@/hooks/useProjectHistory";

const DETAIL_ONLY_EVENTS = [
  "phase:updated",
  "task:created",
  "task:updated",
  "task:deleted",
  "dependency:created",
  "dependency:deleted",
] as const;

// Joins `project:{id}`'s room and invalidates the project detail query on
// any change from other clients (mutations from this client already update
// the cache themselves and are excluded from the broadcast by the server).
// "project:updated" also carries progress/health changes, so it invalidates
// the overview list too — otherwise the map would show stale badges until
// the user navigates back to it.
export function useProjectRealtime(projectId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!projectId) return;
    const socket = getSocket();
    const room = `project:${projectId}`;
    socket.emit("room:join", room);

    const invalidateDetail = () => {
      queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(projectId) });
      queryClient.invalidateQueries({ queryKey: projectHistoryQueryKey(projectId) });
    };
    const invalidateDetailAndOverview = () => {
      invalidateDetail();
      queryClient.invalidateQueries({ queryKey: projectsQueryKey() });
    };

    socket.on("project:updated", invalidateDetailAndOverview);
    for (const event of DETAIL_ONLY_EVENTS) socket.on(event, invalidateDetail);

    return () => {
      socket.emit("room:leave", room);
      socket.off("project:updated", invalidateDetailAndOverview);
      for (const event of DETAIL_ONLY_EVENTS) socket.off(event, invalidateDetail);
    };
  }, [projectId, queryClient]);
}
