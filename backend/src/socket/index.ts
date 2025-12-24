import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import redis from '../config/redis';
import config from '../config';
import { JwtPayload } from '../types';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

interface OnlineUser {
  id: string;
  socketId: string;
  role: string;
}

const onlineUsers = new Map<string, OnlineUser>();

export const initializeSocket = (io: Server): void => {
  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user || user.status !== 'ACTIVE') {
        return next(new Error('Invalid user'));
      }

      socket.userId = user.id;
      socket.userRole = user.role;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    const userRole = socket.userRole!;

    console.log(`User connected: ${userId} (${userRole})`);

    // Store online user
    onlineUsers.set(userId, {
      id: userId,
      socketId: socket.id,
      role: userRole,
    });

    // Store in Redis for multi-instance support
    redis.hset('online_users', userId, JSON.stringify({
      socketId: socket.id,
      role: userRole,
      connectedAt: new Date().toISOString(),
    }));

    // Update provider online status
    if (userRole === 'PROVIDER') {
      prisma.provider.update({
        where: { userId },
        data: { isOnline: true, lastSeenAt: new Date() },
      }).catch(console.error);
    }

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Join chat rooms for active bookings
    joinActiveChats(socket, userId, userRole);

    // Handle joining a chat room
    socket.on('join_chat', async (chatId: string) => {
      try {
        const chat = await prisma.chat.findUnique({
          where: { id: chatId },
          include: {
            booking: {
              include: { provider: true },
            },
          },
        });

        if (!chat) {
          socket.emit('error', { message: 'Chat not found' });
          return;
        }

        // Verify access
        const isCustomer = chat.booking.customerId === userId;
        const isProvider = chat.booking.provider.userId === userId;

        if (!isCustomer && !isProvider) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        socket.join(`chat:${chatId}`);
        socket.emit('joined_chat', { chatId });
      } catch (error) {
        console.error('Join chat error:', error);
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    // Handle leaving a chat room
    socket.on('leave_chat', (chatId: string) => {
      socket.leave(`chat:${chatId}`);
    });

    // Handle sending a message
    socket.on('send_message', async (data: {
      chatId: string;
      content: string;
      messageType?: string;
      metadata?: any;
    }) => {
      try {
        const { chatId, content, messageType = 'text', metadata } = data;

        const chat = await prisma.chat.findUnique({
          where: { id: chatId },
          include: {
            booking: {
              include: { provider: true },
            },
          },
        });

        if (!chat || !chat.isActive) {
          socket.emit('error', { message: 'Chat not found or inactive' });
          return;
        }

        // Verify access
        const isCustomer = chat.booking.customerId === userId;
        const isProvider = chat.booking.provider.userId === userId;

        if (!isCustomer && !isProvider) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        // Create message
        const message = await prisma.message.create({
          data: {
            chatId,
            senderId: userId,
            content,
            messageType,
            metadata,
          },
          include: {
            sender: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        });

        // Update chat timestamp
        await prisma.chat.update({
          where: { id: chatId },
          data: { updatedAt: new Date() },
        });

        // Handle special message types
        if (messageType === 'price_proposal' && metadata?.proposedPrice) {
          await prisma.booking.update({
            where: { id: chat.bookingId },
            data: { serviceCharge: metadata.proposedPrice },
          });
        }

        if (messageType === 'price_approval') {
          await prisma.booking.update({
            where: { id: chat.bookingId },
            data: { customerApprovedPrice: true },
          });
        }

        // Emit to all users in the chat room
        io.to(`chat:${chatId}`).emit('new_message', message);

        // Send notification to offline recipient
        const recipientId = isCustomer ? chat.booking.provider.userId : chat.booking.customerId;
        if (!onlineUsers.has(recipientId)) {
          // Store notification for offline user
          await prisma.notification.create({
            data: {
              userId: recipientId,
              title: 'New Message',
              message: content.substring(0, 100),
              type: 'chat',
              data: { chatId, bookingId: chat.bookingId },
            },
          });
        }
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicator
    socket.on('typing', (chatId: string) => {
      socket.to(`chat:${chatId}`).emit('user_typing', { userId, chatId });
    });

    socket.on('stop_typing', (chatId: string) => {
      socket.to(`chat:${chatId}`).emit('user_stopped_typing', { userId, chatId });
    });

    // Handle read receipts
    socket.on('mark_read', async (data: { chatId: string; messageIds: string[] }) => {
      try {
        const { chatId, messageIds } = data;

        await prisma.message.updateMany({
          where: {
            id: { in: messageIds },
            chatId,
            senderId: { not: userId },
          },
          data: {
            isRead: true,
            readAt: new Date(),
          },
        });

        socket.to(`chat:${chatId}`).emit('messages_read', { messageIds, readBy: userId });
      } catch (error) {
        console.error('Mark read error:', error);
      }
    });

    // Handle booking status updates
    socket.on('booking_status_update', async (data: { bookingId: string; status: string }) => {
      try {
        const { bookingId, status } = data;

        const booking = await prisma.booking.findUnique({
          where: { id: bookingId },
          include: {
            customer: true,
            provider: true,
          },
        });

        if (!booking) return;

        // Notify relevant parties
        io.to(`user:${booking.customerId}`).emit('booking_updated', { bookingId, status });
        io.to(`user:${booking.provider.userId}`).emit('booking_updated', { bookingId, status });
      } catch (error) {
        console.error('Booking status update error:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${userId}`);

      onlineUsers.delete(userId);
      redis.hdel('online_users', userId);

      // Update provider offline status
      if (userRole === 'PROVIDER') {
        await prisma.provider.update({
          where: { userId },
          data: { isOnline: false, lastSeenAt: new Date() },
        }).catch(console.error);
      }
    });
  });
};

async function joinActiveChats(socket: AuthenticatedSocket, userId: string, userRole: string) {
  try {
    let bookings;

    if (userRole === 'PROVIDER') {
      const provider = await prisma.provider.findUnique({
        where: { userId },
      });

      if (provider) {
        bookings = await prisma.booking.findMany({
          where: {
            providerId: provider.id,
            status: { in: ['PENDING', 'ACCEPTED', 'ON_THE_WAY', 'WORK_STARTED', 'WORK_COMPLETED', 'PAYMENT_PENDING'] },
          },
          include: { chat: true },
        });
      }
    } else {
      bookings = await prisma.booking.findMany({
        where: {
          customerId: userId,
          status: { in: ['PENDING', 'ACCEPTED', 'ON_THE_WAY', 'WORK_STARTED', 'WORK_COMPLETED', 'PAYMENT_PENDING'] },
        },
        include: { chat: true },
      });
    }

    if (bookings) {
      for (const booking of bookings) {
        if (booking.chat) {
          socket.join(`chat:${booking.chat.id}`);
        }
      }
    }
  } catch (error) {
    console.error('Join active chats error:', error);
  }
}

export { onlineUsers };
