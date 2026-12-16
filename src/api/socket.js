import { io } from 'socket.io-client';
import { API_BASE_URL } from './client.js';

export const SOCKET_URL = API_BASE_URL;

/**
 * Create a Socket.IO client instance authenticated with a Bearer JWT.
 * @param {string} token
 * @returns {import('socket.io-client').Socket | null}
 */
export function createSocket(token) {
  if (!token) {
    return null;
  }
  return io(SOCKET_URL, {
    transports: ['websocket'],
    auth: { token },
  });
}
