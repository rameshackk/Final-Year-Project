import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

/** Real-time server URL. Dev defaults to the local API; production needs VITE_SOCKET_URL. */
export const SOCKET_URL: string =
  import.meta.env.VITE_SOCKET_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');
export const SOCKET_ENABLED = SOCKET_URL !== '';

export function getSocket(token?: string | null): Socket {
  if (!socket) {
    socket = io(SOCKET_URL || 'http://invalid.local', {
      auth: {
        token: token || localStorage.getItem('skillswap_access_token'),
      },
      transports: ['websocket', 'polling'],
      // On serverless hosting (no VITE_SOCKET_URL in production) the socket stays off and the UI polls.
      autoConnect: SOCKET_ENABLED,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  } else if (token) {
    socket.auth = { token };
    if (SOCKET_ENABLED && !socket.connected) {
      socket.connect();
    }
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
