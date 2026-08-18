import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

// Lazily creates a single client-side Socket.io connection (same origin —
// server.ts mounts Socket.io on the same HTTP server/port as Next.js).
// Only ever called from client-side effects, never at module load time.
export function getSocket(): Socket {
  if (!socket) {
    socket = io({ path: "/socket.io" });
  }
  return socket;
}
