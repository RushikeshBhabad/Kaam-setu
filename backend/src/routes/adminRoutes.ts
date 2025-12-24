import { Router } from 'express';
import { body } from 'express-validator';
import {
  getAllProviders,
  verifyProvider,
  updateUserStatus,
  getDisputes,
  resolveDispute,
  getAnalytics,
  getServiceCategories,
  updateServiceCategory,
  getPlatformSettings,
  updatePlatformSettings,
} from '../controllers/adminController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate, authorize('ADMIN'));

// Providers
router.get('/providers', getAllProviders);
router.post(
  '/providers/:providerId/verify',
  validate([
    body('action').isIn(['approve', 'reject']).withMessage('Invalid action'),
    body('rejectionReason').optional().isString(),
  ]),
  verifyProvider
);

// Users
router.put(
  '/users/:userId/status',
  validate([
    body('status').isIn(['ACTIVE', 'SUSPENDED', 'BANNED']).withMessage('Invalid status'),
    body('reason').optional().isString(),
  ]),
  updateUserStatus
);

// Disputes
router.get('/disputes', getDisputes);
router.post(
  '/disputes/:disputeId/resolve',
  validate([
    body('status').isIn(['RESOLVED_CUSTOMER_FAVOR', 'RESOLVED_PROVIDER_FAVOR', 'CLOSED']).withMessage('Invalid status'),
    body('resolution').notEmpty().withMessage('Resolution is required'),
  ]),
  resolveDispute
);

// Analytics
router.get('/analytics', getAnalytics);

// Service categories
router.get('/services', getServiceCategories);
router.put(
  '/services/:serviceId',
  validate([
    body('name').optional().isString(),
    body('description').optional().isString(),
    body('icon').optional().isString(),
    body('isActive').optional().isBoolean(),
  ]),
  updateServiceCategory
);

// Platform settings
router.get('/settings', getPlatformSettings);
router.put(
  '/settings',
  validate([
    body('platformCommission').optional().isFloat({ min: 0, max: 50 }),
    body('minWithdrawal').optional().isInt({ min: 0 }),
    body('maxWithdrawal').optional().isInt({ min: 0 }),
  ]),
  updatePlatformSettings
);

export default router;
