import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createBooking,
  getCustomerBookings,
  getBookingDetails,
  cancelBooking,
  approveServiceCharge,
  getServiceTypes,
} from '../controllers/bookingController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// Get service types (public)
router.get('/services', getServiceTypes);

// Protected routes
router.post(
  '/',
  authenticate,
  authorize('CUSTOMER'),
  validate([
    body('providerId').isUUID().withMessage('Valid provider ID required'),
    body('serviceTypeId').isUUID().withMessage('Valid service type ID required'),
    body('scheduledDate').isISO8601().withMessage('Valid date required'),
    body('timeSlot').isIn(['MORNING', 'AFTERNOON', 'EVENING']).withMessage('Invalid time slot'),
    body('problemTitle').notEmpty().withMessage('Problem title is required'),
    body('problemDescription').notEmpty().withMessage('Problem description is required'),
    body('serviceAddress').notEmpty().withMessage('Service address is required'),
    body('serviceCity').notEmpty().withMessage('Service city is required'),
    body('servicePincode').notEmpty().withMessage('Service pincode is required'),
  ]),
  createBooking
);

router.get(
  '/my-bookings',
  authenticate,
  authorize('CUSTOMER'),
  getCustomerBookings
);

router.get(
  '/:bookingId',
  authenticate,
  getBookingDetails
);

router.post(
  '/:bookingId/cancel',
  authenticate,
  authorize('CUSTOMER'),
  validate([
    body('cancelReason').optional().isString(),
  ]),
  cancelBooking
);

router.post(
  '/:bookingId/approve-price',
  authenticate,
  authorize('CUSTOMER'),
  approveServiceCharge
);

export default router;
