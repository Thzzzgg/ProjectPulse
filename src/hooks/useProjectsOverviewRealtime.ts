"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/socket-client";
import { projectsQueryKey } from "@/hooks/useProjects";

const EVENTS = ["project:created", "project:updated", "project:archived"] as const;

// Joins the homepage's "projects:overview" room and invalidates the
// projects list on any change from other clients, so the map picks up
// fresh markers via a background refetch — no full page reload.
export function useProjectsOverviewRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getSocket();
    socket.emit("room:join", "projects:overview");

    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: projectsQueryKey() });
    };
    for (const event of EVENTS) socket.on(event, invalidate);

    return () => {
      socket.emit("room:leave", "projects:overview");
      for (const event of EVENTS) socket.off(event, invalidate);
    };
  }, [queryClient]);
}
