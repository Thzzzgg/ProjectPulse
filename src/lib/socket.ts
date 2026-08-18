import type { Server as SocketIOServer } from "socket.io";

// server.ts (run directly by tsx) and API route handlers (compiled through
// Next's own bundler) load this file as two separate module instances, so a
// plain module-scoped variable would not be shared between them. Stashing
// the instance on globalThis (same trick as the Prisma client singleton)
// makes both sides see the same Socket.io server.
const globalForIO = globalThis as unknown as { __socketIO?: SocketIOServer };

export function setIO(server: SocketIOServer) {
  globalForIO.__socketIO = server;
}

export function getIO(): SocketIOServer {
  if (!globalForIO.__socketIO) {
    throw new Error("Socket.io server has not been initialized yet");
  }
  return globalForIO.__socketIO;
}

// A broadcast failure must never turn an already-committed database write
// into an error response for the caller — mutation routes call this instead
// of getIO() directly so a Socket.io hiccup only costs realtime freshness,
// not the mutation's success response.
export function broadcast(room: string, event: string, payload: unknown): void {
  try {
    globalForIO.__socketIO?.to(room).emit(event, payload);
  } catch (err) {
    console.error(`Failed to broadcast "${event}" to room "${room}"`, err);
  }
}
