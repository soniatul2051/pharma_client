/** Real-time stock/dashboard sync client (SRS §4.4, §6.1) — mirrors backend/src/realtime/socket.service.ts.
 *  A single shared socket per browser tab, connected once a session exists. */
import { io, type Socket } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8030/api/v1';
// Socket.IO attaches to the raw HTTP server, not the /api/v1 REST path.
const SOCKET_URL = API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

let socket: Socket | null = null;

export const connectSocket = (token: string): Socket => {
  if (socket?.connected) return socket;
  socket?.disconnect();
  socket = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};

export const getSocket = () => socket;
