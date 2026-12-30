import { io, type Socket } from 'socket.io-client';

// In production you can host the frontend on Netlify and point this to your
// realtime Node server (Render/Railway/Fly/etc). Leave empty for same-origin.
const SERVER_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.trim() || undefined;

export const socket: Socket = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 700,
  reconnectionDelayMax: 4000,
});

/**
 * Promise wrapper around Socket.IO acknowledgements with a hard timeout so
 * the UI never hangs forever on a dropped connection.
 */
export function emitAck<T>(event: string, payload: unknown, timeoutMs = 10000): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!socket.connected) socket.connect();
    socket.timeout(timeoutMs).emit(event, payload, (err: Error | null, response: T) => {
      if (err) {
        reject(new Error('Server se jawab nahi mila. Connection check karke dobara try karein.'));
        return;
      }
      resolve(response);
    });
  });
}

export function fire(event: string, payload: unknown): void {
  if (!socket.connected) socket.connect();
  socket.emit(event, payload);
}
