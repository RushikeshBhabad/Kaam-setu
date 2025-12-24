import { Router } from 'express';
import { body } from 'express-validator';
import {
  getChat,
  getChatMessages,
  sendMessage,
  getUserChats,
} from '../controllers/chatController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// Get user's chats
router.get(
  '/',
  authenticate,
  getUserChats
);

// Get chat by booking ID
router.get(
  '/booking/:bookingId',
  authenticate,
  getChat
);

// Get chat messages
router.get(
  '/:chatId/messages',
  authenticate,
  getChatMessages
);

// Send message (REST fallback)
router.post(
  '/:chatId/messages',
  authenticate,
  validate([
    body('content').notEmpty().withMessage('Message content is required'),
    body('messageType').optional().isIn(['text', 'image', 'price_proposal', 'price_approval']),
    body('metadata').optional().isObject(),
  ]),
  sendMessage
);

export default router;
