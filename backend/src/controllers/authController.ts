import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import prisma from '../config/database';
import config from '../config';
import { AuthenticatedRequest } from '../middleware/auth';
import { generateOTP, storeOTP, verifyOTP, formatPhoneNumber } from '../utils/helpers';
import { sendOTPEmail } from '../services/emailService';

// Register new user
export const register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { phone, email, password, firstName, lastName, city, state, role, pincode, address } = req.body;

    // Validate required fields
    if (!phone) {
      res.status(400).json({ success: false, error: 'Phone number is required' });
      return;
    }
    if (!email) {
      res.status(400).json({ success: false, error: 'Email is required' });
      return;
    }
    if (!password) {
      res.status(400).json({ success: false, error: 'Password is required' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ success: false, error: 'Password must be at least 6 characters' });
      return;
    }
    if (!firstName) {
      res.status(400).json({ success: false, error: 'First name is required' });
      return;
    }

    const formattedPhone = formatPhoneNumber(phone);

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: formattedPhone },
          ...(email ? [{ email }] : []),
        ],
      },
    });

    if (existingUser) {
      res.status(400).json({
        success: false,
        error: existingUser.phone === formattedPhone 
          ? 'Phone number already registered' 
          : 'Email already registered',
      });
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        phone: formattedPhone,
        email,
        passwordHash,
        firstName,
        lastName,
        city,
        state,
        role: role || 'CUSTOMER',
        pincode,
        address,
        status: 'PENDING_VERIFICATION',
        wallet: {
          create: {
            balance: 0,
          },
        },
      },
      select: {
        id: true,
        phone: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
      },
    });

    // If registering as provider, create provider profile with auto-verification
    if (role === 'PROVIDER') {
      await prisma.provider.create({
        data: {
          userId: user.id,
          verificationStatus: 'VERIFIED', // Auto-verify providers
          isAvailable: true,
        },
      });
    }

    // Don't send OTP on registration - will be sent on first login
    // User needs to verify email on their first login attempt

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please login to continue.',
      data: {
        user,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed. Please try again.',
    });
  }
};

// Verify OTP
export const verifyOTPHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { phone, email, otp, purpose } = req.body;
    
    // Support both email and phone verification
    const identifier = email || (phone ? formatPhoneNumber(phone) : null);
    
    if (!identifier) {
      res.status(400).json({
        success: false,
        error: 'Email or phone is required',
      });
      return;
    }

    const isValid = await verifyOTP(identifier, otp, purpose);

    if (!isValid) {
      res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP',
      });
      return;
    }

    // Find user by email or phone
    const user = await prisma.user.findFirst({
      where: email 
        ? { email: identifier }
        : { phone: identifier },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    // Update user verification status
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(email ? { isEmailVerified: true } : { isPhoneVerified: true }),
        status: 'ACTIVE',
      },
      select: {
        id: true,
        phone: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
      },
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: updatedUser.id, role: updatedUser.role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn } as SignOptions
    );

    res.json({
      success: true,
      message: email ? 'Email verified successfully' : 'Phone verified successfully',
      data: {
        user: updatedUser,
        token,
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      error: 'Verification failed. Please try again.',
    });
  }
};

// Resend OTP
export const resendOTP = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { phone, email, purpose } = req.body;
    
    // Support both email and phone
    const identifier = email || (phone ? formatPhoneNumber(phone) : null);
    
    if (!identifier) {
      res.status(400).json({
        success: false,
        error: 'Email or phone is required',
      });
      return;
    }

    const user = await prisma.user.findFirst({
      where: email 
        ? { email: identifier }
        : { phone: identifier },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    const otp = generateOTP();
    await storeOTP(identifier, otp, purpose);
    
    // Send OTP via email if email provided
    if (email && user.email) {
      await sendOTPEmail(user.email, otp, purpose);
    }

    res.json({
      success: true,
      message: email ? 'OTP sent to your email' : 'OTP sent successfully',
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send OTP. Please try again.',
    });
  }
};

// Login
export const login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { phone, email, password } = req.body;

    // Validate input
    if (!email && !phone) {
      res.status(400).json({
        success: false,
        error: 'Please provide email or phone number',
      });
      return;
    }

    if (!password) {
      res.status(400).json({
        success: false,
        error: 'Password is required',
      });
      return;
    }
    
    // Support login via email or phone
    let user;
    if (email) {
      user = await prisma.user.findUnique({
        where: { email },
        include: {
          provider: {
            select: {
              id: true,
              verificationStatus: true,
              isAvailable: true,
              isProfileComplete: true,
            },
          },
        },
      });
    } else if (phone) {
      const formattedPhone = formatPhoneNumber(phone);
      user = await prisma.user.findUnique({
        where: { phone: formattedPhone },
        include: {
          provider: {
            select: {
              id: true,
              verificationStatus: true,
              isAvailable: true,
              isProfileComplete: true,
            },
          },
        },
      });
    }

    if (!user) {
      res.status(401).json({
        success: false,
        error: email ? 'No account found with this email' : 'No account found with this phone number',
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        error: 'Incorrect password',
      });
      return;
    }

    if (user.status === 'BANNED') {
      res.status(403).json({
        success: false,
        error: 'Your account has been banned. Contact support for assistance.',
      });
      return;
    }

    if (user.status === 'SUSPENDED') {
      res.status(403).json({
        success: false,
        error: 'Your account is suspended. Contact support for assistance.',
      });
      return;
    }

    // Check verification status - prefer email verification
    const isVerified = user.isEmailVerified || user.isPhoneVerified;
    
    if (!isVerified) {
      // Send OTP for verification via email
      const otp = generateOTP();
      const identifier = user.email || user.phone;
      await storeOTP(identifier, otp, 'login');
      
      if (user.email) {
        await sendOTPEmail(user.email, otp, 'login');
      }

      res.status(403).json({
        success: false,
        error: 'Account not verified',
        data: {
          requiresVerification: true,
          verificationType: user.email ? 'email' : 'phone',
          identifier: user.email || user.phone,
        },
      });
      return;
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn } as SignOptions
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          phone: user.phone,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          status: user.status,
          city: user.city,
          state: user.state,
          provider: user.provider,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed. Please try again.',
    });
  }
};

// Get current user profile
export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        city: true,
        state: true,
        pincode: true,
        address: true,
        role: true,
        status: true,
        isPhoneVerified: true,
        isEmailVerified: true,
        createdAt: true,
        provider: {
          include: {
            services: {
              include: {
                serviceType: true,
              },
            },
          },
        },
        wallet: {
          select: {
            balance: true,
            pendingBalance: true,
            totalEarned: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile',
    });
  }
};

// Update profile
export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { firstName, lastName, email, city, state, pincode, address, avatar } = req.body;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName,
        lastName,
        email,
        city,
        state,
        pincode,
        address,
        avatar,
      },
      select: {
        id: true,
        phone: true,
        email: true,
        firstName: true,
        lastName: true,
        avatar: true,
        city: true,
        state: true,
        pincode: true,
        address: true,
        role: true,
        status: true,
      },
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile',
    });
  }
};

// Change password
export const changePassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!isPasswordValid) {
      res.status(400).json({
        success: false,
        error: 'Current password is incorrect',
      });
      return;
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password',
    });
  }
};
