'use client';

import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export const getSocket = (): Socket | null => socket;

export const connectSocket = (token: string): Socket => {
  if (socket?.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinChat = (chatId: string): void => {
  socket?.emit('join_chat', chatId);
};

export const leaveChat = (chatId: string): void => {
  socket?.emit('leave_chat', chatId);
};

export const sendMessage = (data: {
  chatId: string;
  content: string;
  messageType?: string;
  metadata?: any;
}): void => {
  socket?.emit('send_message', data);
};

export const startTyping = (chatId: string): void => {
  socket?.emit('typing', chatId);
};

export const stopTyping = (chatId: string): void => {
  socket?.emit('stop_typing', chatId);
};

export const markMessagesRead = (chatId: string, messageIds: string[]): void => {
  socket?.emit('mark_read', { chatId, messageIds });
};

export default {
  getSocket,
  connectSocket,
  disconnectSocket,
  joinChat,
  leaveChat,
  sendMessage,
  startTyping,
  stopTyping,
  markMessagesRead,
};
