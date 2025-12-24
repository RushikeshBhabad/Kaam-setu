import { Router } from 'express';
import { body } from 'express-validator';
import {
  initiatePayment,
  completeMockPayment,
  releasePayment,
  getPaymentHistory,
  getWallet,
  requestWithdrawal,
  getRazorpayKey,
  verifyRazorpayPayment,
  razorpayWebhook,
} from '../controllers/paymentController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// Initiate payment
router.post(
  '/initiate',
  authenticate,
  authorize('CUSTOMER'),
  validate([
    body('bookingId').isUUID().withMessage('Valid booking ID required'),
    body('paymentType').isIn(['VISIT_CHARGE', 'SERVICE_CHARGE']).withMessage('Invalid payment type'),
  ]),
  initiatePayment
);

// Complete mock payment
router.post(
  '/:paymentId/mock-complete',
  authenticate,
  validate([
    body('success').isBoolean().withMessage('success is required'),
  ]),
  completeMockPayment
);

// Release payment (Admin or auto)
router.post(
  '/release/:bookingId',
  authenticate,
  authorize('ADMIN'),
  releasePayment
);

// Get payment history
router.get(
  '/history',
  authenticate,
  getPaymentHistory
);

// Wallet routes
router.get(
  '/wallet',
  authenticate,
  getWallet
);

router.post(
  '/wallet/withdraw',
  authenticate,
  authorize('PROVIDER'),
  validate([
    body('amount').isInt({ min: 1 }).withMessage('Valid amount required'),
  ]),
  requestWithdrawal
);

// Razorpay routes
router.get(
  '/razorpay/key',
  authenticate,
  getRazorpayKey
);

router.post(
  '/razorpay/verify',
  authenticate,
  validate([
    body('razorpay_order_id').notEmpty().withMessage('Order ID required'),
    body('razorpay_payment_id').notEmpty().withMessage('Payment ID required'),
    body('razorpay_signature').notEmpty().withMessage('Signature required'),
  ]),
  verifyRazorpayPayment
);

// Razorpay webhook (no auth - Razorpay calls this)
router.post('/razorpay/webhook', razorpayWebhook);

export default router;
