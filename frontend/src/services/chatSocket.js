import { io } from 'socket.io-client';
import { apiBaseUrl } from './baseApi';

let socket;
export function getChatSocket() {
  if (!socket) socket = io(new URL(apiBaseUrl).origin, {
    autoConnect: false, withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
  });
  return socket;
}

export function disconnectChatSocket() {
  socket?.disconnect();
}
