import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  verifyOTPHandler,
  resendOTP,
  getProfile,
  updateProfile,
  changePassword,
} from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

// Register
router.post(
  '/register',
  validate([
    body('phone').optional().isMobilePhone('en-IN').withMessage('Valid Indian phone number required'),
    body('email').optional().isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
    body('city').notEmpty().withMessage('City is required'),
    body('state').notEmpty().withMessage('State is required'),
    body('role').optional().isIn(['CUSTOMER', 'PROVIDER']).withMessage('Invalid role'),
  ]),
  register
);

// Login
router.post(
  '/login',
  validate([
    body('phone').optional().isMobilePhone('en-IN').withMessage('Valid Indian phone number required'),
    body('email').optional().isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ]),
  login
);

// Verify OTP
router.post(
  '/verify-otp',
  validate([
    body('phone').optional().isMobilePhone('en-IN').withMessage('Valid Indian phone number required'),
    body('email').optional().isEmail().withMessage('Valid email required'),
    body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
    body('purpose').isIn(['register', 'login', 'reset_password', 'verification']).withMessage('Invalid purpose'),
  ]),
  verifyOTPHandler
);

// Resend OTP
router.post(
  '/resend-otp',
  validate([
    body('phone').optional().isMobilePhone('en-IN').withMessage('Valid Indian phone number required'),
    body('email').optional().isEmail().withMessage('Valid email required'),
    body('purpose').isIn(['register', 'login', 'reset_password', 'verification']).withMessage('Invalid purpose'),
  ]),
  resendOTP
);

// Protected routes
router.get('/profile', authenticate, getProfile);

router.put(
  '/profile',
  authenticate,
  validate([
    body('firstName').optional().notEmpty(),
    body('lastName').optional().notEmpty(),
    body('email').optional().isEmail(),
    body('city').optional().notEmpty(),
    body('state').optional().notEmpty(),
  ]),
  updateProfile
);

router.put(
  '/change-password',
  authenticate,
  validate([
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ]),
  changePassword
);

export default router;
