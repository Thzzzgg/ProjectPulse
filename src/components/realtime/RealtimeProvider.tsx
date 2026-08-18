"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getSocket } from "@/lib/socket-client";

const RealtimeContext = createContext<{ connected: boolean }>({ connected: false });

export function useRealtimeStatus() {
  return useContext(RealtimeContext);
}

// Establishes the Socket.io connection once at app root and exposes
// connection status. Room join/leave for specific views lives in
// useProjectRealtime / useProjectsOverviewRealtime, not here.
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    setConnected(socket.connected);

    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, []);

  return <RealtimeContext.Provider value={{ connected }}>{children}</RealtimeContext.Provider>;
}
