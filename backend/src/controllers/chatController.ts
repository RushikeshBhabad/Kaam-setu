import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

// Get chat by booking ID
export const getChat = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        provider: true,
      },
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        error: 'Booking not found',
      });
      return;
    }

    // Verify access
    const isCustomer = booking.customerId === userId;
    const isProvider = booking.provider.userId === userId;

    if (!isCustomer && !isProvider) {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    const chat = await prisma.chat.findUnique({
      where: { bookingId },
      include: {
        messages: {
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
          orderBy: { createdAt: 'asc' },
        },
        booking: {
          select: {
            bookingNumber: true,
            status: true,
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
            provider: {
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!chat) {
      res.status(404).json({
        success: false,
        error: 'Chat not found',
      });
      return;
    }

    res.json({
      success: true,
      data: chat,
    });
  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch chat',
    });
  }
};

// Get chat messages with pagination
export const getChatMessages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { chatId } = req.params;
    const { before, limit = '50' } = req.query;

    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        booking: {
          include: {
            provider: true,
          },
        },
      },
    });

    if (!chat) {
      res.status(404).json({
        success: false,
        error: 'Chat not found',
      });
      return;
    }

    // Verify access
    const isCustomer = chat.booking.customerId === userId;
    const isProvider = chat.booking.provider.userId === userId;

    if (!isCustomer && !isProvider) {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    const limitNum = parseInt(limit as string);
    
    const whereClause: any = { chatId };
    if (before) {
      whereClause.createdAt = { lt: new Date(before as string) };
    }

    const messages = await prisma.message.findMany({
      where: whereClause,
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
      orderBy: { createdAt: 'desc' },
      take: limitNum,
    });

    // Mark messages as read
    await prisma.message.updateMany({
      where: {
        chatId,
        senderId: { not: userId },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    res.json({
      success: true,
      data: messages.reverse(),
    });
  } catch (error) {
    console.error('Get chat messages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch messages',
    });
  }
};

// Send message (REST fallback, prefer WebSocket)
export const sendMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { chatId } = req.params;
    const { content, messageType = 'text', metadata } = req.body;

    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        booking: {
          include: {
            provider: true,
          },
        },
      },
    });

    if (!chat) {
      res.status(404).json({
        success: false,
        error: 'Chat not found',
      });
      return;
    }

    // Verify access
    const isCustomer = chat.booking.customerId === userId;
    const isProvider = chat.booking.provider.userId === userId;

    if (!isCustomer && !isProvider) {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    if (!chat.isActive) {
      res.status(400).json({
        success: false,
        error: 'Chat is no longer active',
      });
      return;
    }

    const message = await prisma.message.create({
      data: {
        chatId,
        senderId: userId!,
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

    // Handle price proposal
    if (messageType === 'price_proposal' && metadata?.proposedPrice) {
      await prisma.booking.update({
        where: { id: chat.bookingId },
        data: {
          serviceCharge: metadata.proposedPrice,
        },
      });
    }

    // Handle price approval
    if (messageType === 'price_approval') {
      await prisma.booking.update({
        where: { id: chat.bookingId },
        data: {
          customerApprovedPrice: true,
        },
      });
    }

    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send message',
    });
  }
};

// Get user's active chats
export const getUserChats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    let where: any = {};

    if (userRole === 'PROVIDER') {
      const provider = await prisma.provider.findUnique({
        where: { userId },
      });

      if (!provider) {
        res.status(404).json({
          success: false,
          error: 'Provider not found',
        });
        return;
      }

      where = {
        booking: { providerId: provider.id },
      };
    } else {
      where = {
        booking: { customerId: userId },
      };
    }

    const chats = await prisma.chat.findMany({
      where,
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            customerId: true,
            providerId: true,
            customer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
            provider: {
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                  },
                },
              },
            },
            serviceType: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Add unread count
    const chatsWithUnread = await Promise.all(
      chats.map(async (chat: { id: string; messages: unknown[] }) => {
        const unreadCount = await prisma.message.count({
          where: {
            chatId: chat.id,
            senderId: { not: userId },
            isRead: false,
          },
        });

        return {
          ...chat,
          unreadCount,
          lastMessage: chat.messages[0] || null,
        };
      })
    );

    // Group chats by the other party (provider for customer, customer for provider)
    // and keep only the most recent chat for each unique pair
    const uniqueChatsMap = new Map<string, typeof chatsWithUnread[0]>();
    
    for (const chat of chatsWithUnread) {
      // Determine the key based on user role
      const otherPartyId = userRole === 'PROVIDER' 
        ? (chat as any).booking?.customerId 
        : (chat as any).booking?.providerId;
      
      if (otherPartyId && !uniqueChatsMap.has(otherPartyId)) {
        // Keep the first one (most recent due to ordering)
        uniqueChatsMap.set(otherPartyId, chat);
      }
    }

    const uniqueChats = Array.from(uniqueChatsMap.values());

    res.json({
      success: true,
      data: uniqueChats,
    });
  } catch (error) {
    console.error('Get user chats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch chats',
    });
  }
};
