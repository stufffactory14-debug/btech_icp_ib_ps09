import { io } from 'socket.io-client'

let socket

export function getArenaSocket() {
  const endpoint = import.meta.env.VITE_SOCKET_URL
  if (!endpoint) return null
  if (!socket) socket = io(endpoint, { autoConnect: false, transports: ['websocket', 'polling'] })
  return socket
}
