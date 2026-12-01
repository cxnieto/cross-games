import { io, type Socket } from "socket.io-client";
import { API_BASE } from "./api.ts";

let socket: Socket | null = null;

// Socket compartido, autenticado vía cookie de sesión (withCredentials).
export function getSocket(): Socket {
  if (!socket) {
    const opts = { withCredentials: true, autoConnect: true };
    socket = /^https?:/.test(API_BASE) ? io(API_BASE, opts) : io(opts);
  }
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
