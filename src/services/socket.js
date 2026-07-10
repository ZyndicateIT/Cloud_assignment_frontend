import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const initiateSocket = (userId) => {
  if (socket) {
    socket.disconnect();
  }
  
  socket = io(SOCKET_URL);
  
  socket.on('connect', () => {
    console.log('WebSocket Connected');
    if (userId) {
      socket.emit('join', userId);
    }
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('WebSocket Disconnected');
  }
};

export const getSocket = () => socket;
