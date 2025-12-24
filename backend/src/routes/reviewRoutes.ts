import { Router } from 'express';
import { body } from 'express-validator';
import {
  createReview,
  getProviderReviews,
  getCustomerReviews,
} from '../controllers/reviewController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// Create review
router.post(
  '/',
  authenticate,
  authorize('CUSTOMER'),
  validate([
    body('bookingId').isUUID().withMessage('Valid booking ID required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().isString(),
    body('punctualityRating').optional().isInt({ min: 1, max: 5 }),
    body('qualityRating').optional().isInt({ min: 1, max: 5 }),
    body('behaviorRating').optional().isInt({ min: 1, max: 5 }),
  ]),
  createReview
);

// Get provider reviews
router.get(
  '/provider/:providerId',
  getProviderReviews
);

// Get customer's given reviews
router.get(
  '/my-reviews',
  authenticate,
  authorize('CUSTOMER'),
  getCustomerReviews
);

export default router;
