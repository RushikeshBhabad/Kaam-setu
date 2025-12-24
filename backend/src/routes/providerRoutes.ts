import { Router } from 'express';
import { body, query } from 'express-validator';
import {
  getProviderProfile,
  updateProviderProfile,
  getProviderAvailability,
  setProviderAvailability,
  toggleOnlineStatus,
  getProviderBookings,
  updateBookingStatus,
  searchProviders,
  getProviderDashboard,
  uploadIdProof,
} from '../controllers/providerController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// Public routes
router.get('/search', searchProviders);
router.get('/:providerId', getProviderProfile);
router.get('/:providerId/availability', getProviderAvailability);

// Protected routes (Provider only)
router.get(
  '/me/dashboard',
  authenticate,
  authorize('PROVIDER'),
  getProviderDashboard
);

router.put(
  '/me/profile',
  authenticate,
  authorize('PROVIDER'),
  validate([
    body('businessName').optional().isString(),
    body('bio').optional().isString(),
    body('experience').optional().isInt({ min: 0 }),
    body('visitCharge').optional().isInt({ min: 0 }),
    body('serviceRadius').optional().isInt({ min: 1, max: 50 }),
    body('serviceCategories').optional().isArray(),
  ]),
  updateProviderProfile
);

router.put(
  '/me/availability',
  authenticate,
  authorize('PROVIDER'),
  validate([
    body('availability').isArray().withMessage('Availability array is required'),
  ]),
  setProviderAvailability
);

router.put(
  '/me/status',
  authenticate,
  authorize('PROVIDER'),
  validate([
    body('isAvailable').isBoolean().withMessage('isAvailable is required'),
  ]),
  toggleOnlineStatus
);

router.get(
  '/me/bookings',
  authenticate,
  authorize('PROVIDER'),
  getProviderBookings
);

router.put(
  '/me/bookings/:bookingId/status',
  authenticate,
  authorize('PROVIDER'),
  validate([
    body('status').isIn([
      'ACCEPTED', 'REJECTED', 'ON_THE_WAY', 'WORK_STARTED', 
      'WORK_COMPLETED', 'CANCELLED'
    ]).withMessage('Invalid status'),
    body('serviceCharge').optional().isInt({ min: 0 }),
    body('cancelReason').optional().isString(),
  ]),
  updateBookingStatus
);

router.post(
  '/me/id-proof',
  authenticate,
  authorize('PROVIDER'),
  validate([
    body('idProofType').notEmpty().withMessage('ID proof type is required'),
    body('idProofUrl').notEmpty().withMessage('ID proof URL is required'),
  ]),
  uploadIdProof
);

// Complete provider setup (first-time login)
router.post(
  '/me/complete-setup',
  authenticate,
  authorize('PROVIDER'),
  async (req: any, res) => {
    try {
      const userId = req.user?.id;
      
      const prisma = (await import('../config/database')).default;
      
      const provider = await prisma.provider.update({
        where: { userId },
        data: { isProfileComplete: true },
      });

      res.json({
        success: true,
        message: 'Profile setup completed',
        data: provider,
      });
    } catch (error) {
      console.error('Complete setup error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete setup',
      });
    }
  }
);

export default router;
