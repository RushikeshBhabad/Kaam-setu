import { Response } from 'express';
import prisma from '../config/database';
import config from '../config';
import { AuthenticatedRequest } from '../middleware/auth';
import { generatePaymentNumber, calculatePlatformFee } from '../utils/helpers';
import { v4 as uuidv4 } from 'uuid';
import * as razorpayService from '../services/razorpayService';

// Check if Razorpay is configured
const isRazorpayConfigured = (): boolean => {
  return !!(config.razorpay.keyId && config.razorpay.keySecret);
};

// Get Razorpay key for frontend
export const getRazorpayKey = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    res.json({
      success: true,
      data: {
        keyId: config.razorpay.keyId,
        isConfigured: isRazorpayConfigured(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get Razorpay key',
    });
  }
};

// Initiate payment (mock)
export const initiatePayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const { bookingId, paymentType } = req.body;

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        customerId,
      },
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        error: 'Booking not found',
      });
      return;
    }

    let amount = 0;
    if (paymentType === 'VISIT_CHARGE') {
      if (booking.status !== 'ACCEPTED') {
        res.status(400).json({
          success: false,
          error: 'Visit charge can only be paid after booking is accepted',
        });
        return;
      }
      amount = booking.visitCharge;
    } else if (paymentType === 'SERVICE_CHARGE') {
      if (!['PAYMENT_PENDING', 'WORK_COMPLETED'].includes(booking.status)) {
        res.status(400).json({
          success: false,
          error: 'Service charge payment not yet due',
        });
        return;
      }
      if (!booking.serviceCharge && !booking.visitCharge) {
        res.status(400).json({
          success: false,
          error: 'Service charge not set by provider',
        });
        return;
      }
      // Use serviceCharge if set, otherwise use visitCharge as fallback
      amount = booking.serviceCharge || booking.visitCharge;
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid payment type',
      });
      return;
    }

    const platformFee = calculatePlatformFee(amount);
    const providerAmount = amount - platformFee;

    // Create Razorpay order if configured, otherwise use mock
    let razorpayOrderId = null;
    let razorpayOrder = null;
    
    if (isRazorpayConfigured()) {
      try {
        // Receipt must be max 40 chars - use shortened format
        const shortBookingId = bookingId.slice(0, 8);
        const shortPaymentType = paymentType === 'VISIT_CHARGE' ? 'VC' : 'SC';
        razorpayOrder = await razorpayService.createOrder({
          amount,
          receipt: `bk_${shortBookingId}_${shortPaymentType}_${Date.now().toString(36)}`,
          notes: {
            bookingId,
            paymentType,
            customerId: customerId || '',
          },
        });
        razorpayOrderId = razorpayOrder.id;
      } catch (err) {
        console.error('Razorpay order creation failed, falling back to mock:', err);
      }
    }

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        paymentNumber: generatePaymentNumber(),
        bookingId,
        amount,
        platformFee,
        providerAmount,
        paymentType,
        status: 'PENDING',
        razorpayOrderId,
        mockTransactionId: razorpayOrderId ? null : uuidv4(),
      },
    });

    if (razorpayOrder) {
      res.json({
        success: true,
        message: 'Payment order created. Complete payment via Razorpay.',
        data: {
          payment,
          razorpay: {
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            keyId: config.razorpay.keyId,
          },
          amount,
          paymentMethod: 'razorpay',
        },
      });
    } else {
      res.json({
        success: true,
        message: 'Payment initiated. Complete the mock payment.',
        data: {
          payment,
          mockPaymentUrl: `/api/payments/${payment.id}/mock-complete`,
          amount,
          paymentMethod: 'mock',
        },
      });
    }
  } catch (error) {
    console.error('Initiate payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initiate payment',
    });
  }
};

// Complete mock payment
export const completeMockPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { paymentId } = req.params;
    const { success } = req.body;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        booking: {
          include: {
            provider: true,
          },
        },
      },
    });

    if (!payment) {
      res.status(404).json({
        success: false,
        error: 'Payment not found',
      });
      return;
    }

    if (payment.status !== 'PENDING') {
      res.status(400).json({
        success: false,
        error: 'Payment already processed',
      });
      return;
    }

    if (!success) {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'FAILED' },
      });

      res.json({
        success: false,
        message: 'Payment failed',
      });
      return;
    }

    // Update payment status to held in escrow
    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'HELD_IN_ESCROW',
        paidAt: new Date(),
      },
    });

    // Update customer wallet (deduct balance or just record)
    const customerWallet = await prisma.wallet.findUnique({
      where: { userId: payment.booking.customerId },
    });

    if (customerWallet) {
      await prisma.walletTransaction.create({
        data: {
          walletId: customerWallet.id,
          paymentId,
          amount: -payment.amount,
          type: 'DEBIT',
          description: `Payment for booking #${payment.booking.bookingNumber}`,
          balanceBefore: customerWallet.balance,
          balanceAfter: customerWallet.balance - payment.amount,
        },
      });
    }

    // Update provider wallet pending balance
    const providerWallet = await prisma.wallet.findUnique({
      where: { userId: payment.booking.provider.userId },
    });

    if (providerWallet) {
      await prisma.wallet.update({
        where: { id: providerWallet.id },
        data: {
          pendingBalance: { increment: payment.providerAmount },
        },
      });
    }

    // Update booking status based on payment type
    if (payment.paymentType === 'VISIT_CHARGE') {
      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: { 
          status: 'ON_THE_WAY',
        },
      });
    } else if (payment.paymentType === 'SERVICE_CHARGE') {
      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: { 
          status: 'COMPLETED',
          customerApprovedPrice: true,
        },
      });
    }

    res.json({
      success: true,
      message: 'Payment successful. Funds held in escrow.',
      data: updatedPayment,
    });
  } catch (error) {
    console.error('Complete mock payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to complete payment',
    });
  }
};

// Release payment to provider (after job completion)
export const releasePayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        payments: {
          where: { status: 'HELD_IN_ESCROW' },
        },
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

    if (booking.status !== 'COMPLETED' && req.user?.role !== 'ADMIN') {
      res.status(400).json({
        success: false,
        error: 'Payment can only be released after job completion',
      });
      return;
    }

    // Release all held payments
    for (const payment of booking.payments) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'RELEASED',
          releasedAt: new Date(),
        },
      });

      // Update provider wallet
      const providerWallet = await prisma.wallet.findUnique({
        where: { userId: booking.provider.userId },
      });

      if (providerWallet) {
        await prisma.wallet.update({
          where: { id: providerWallet.id },
          data: {
            balance: { increment: payment.providerAmount },
            pendingBalance: { decrement: payment.providerAmount },
            totalEarned: { increment: payment.providerAmount },
          },
        });

        await prisma.walletTransaction.create({
          data: {
            walletId: providerWallet.id,
            paymentId: payment.id,
            amount: payment.providerAmount,
            type: 'CREDIT',
            description: `Earnings from booking #${booking.bookingNumber}`,
            balanceBefore: providerWallet.balance,
            balanceAfter: providerWallet.balance + payment.providerAmount,
          },
        });
      }
    }

    // Update provider total earnings
    const totalReleased = booking.payments.reduce((sum: number, p: { providerAmount: number }) => sum + p.providerAmount, 0);
    await prisma.provider.update({
      where: { id: booking.providerId },
      data: {
        totalEarnings: { increment: totalReleased },
      },
    });

    res.json({
      success: true,
      message: 'Payment released to provider',
    });
  } catch (error) {
    console.error('Release payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to release payment',
    });
  }
};

// Get payment history
export const getPaymentHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { provider: true },
    });

    let where: any = {};

    if (user?.role === 'PROVIDER' && user.provider) {
      where = {
        booking: { providerId: user.provider.id },
      };
    } else {
      where = {
        booking: { customerId: userId },
      };
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          booking: {
            select: {
              bookingNumber: true,
              serviceType: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.payment.count({ where }),
    ]);

    res.json({
      success: true,
      data: payments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payment history',
    });
  }
};

// Get wallet details
export const getWallet = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    const wallet = await prisma.wallet.findUnique({
      where: { userId },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!wallet) {
      res.status(404).json({
        success: false,
        error: 'Wallet not found',
      });
      return;
    }

    res.json({
      success: true,
      data: wallet,
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch wallet',
    });
  }
};

// Request withdrawal (mock)
export const requestWithdrawal = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { amount } = req.body;

    const wallet = await prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      res.status(404).json({
        success: false,
        error: 'Wallet not found',
      });
      return;
    }

    if (amount > wallet.balance) {
      res.status(400).json({
        success: false,
        error: 'Insufficient balance',
      });
      return;
    }

    // Get admin settings
    const settings = await prisma.adminSettings.findFirst();
    const minWithdrawal = settings?.minWithdrawal || 100;
    const maxWithdrawal = settings?.maxWithdrawal || 50000;

    if (amount < minWithdrawal) {
      res.status(400).json({
        success: false,
        error: `Minimum withdrawal amount is ₹${minWithdrawal}`,
      });
      return;
    }

    if (amount > maxWithdrawal) {
      res.status(400).json({
        success: false,
        error: `Maximum withdrawal amount is ₹${maxWithdrawal}`,
      });
      return;
    }

    // Process mock withdrawal
    await prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        balance: { decrement: amount },
        totalWithdrawn: { increment: amount },
      },
    });

    await prisma.walletTransaction.create({
      data: {
        walletId: wallet.id,
        amount: -amount,
        type: 'WITHDRAWAL',
        description: 'Withdrawal to bank account (mock)',
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance - amount,
      },
    });

    res.json({
      success: true,
      message: `₹${amount} withdrawn successfully (mock)`,
    });
  } catch (error) {
    console.error('Request withdrawal error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process withdrawal',
    });
  }
};

// Verify Razorpay Payment
export const verifyRazorpayPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentId } = req.body;

    // Find the payment record
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { id: paymentId },
          { razorpayOrderId: razorpay_order_id },
        ],
      },
      include: {
        booking: {
          include: {
            provider: true,
            customer: true,
          },
        },
      },
    });

    if (!payment) {
      res.status(404).json({
        success: false,
        error: 'Payment not found',
      });
      return;
    }

    if (payment.status !== 'PENDING') {
      res.status(400).json({
        success: false,
        error: 'Payment already processed',
      });
      return;
    }

    // Verify signature
    const isValid = razorpayService.verifyPaymentSignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    if (!isValid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { 
          status: 'FAILED',
          razorpayPaymentId: razorpay_payment_id,
        },
      });

      res.status(400).json({
        success: false,
        error: 'Payment verification failed',
      });
      return;
    }

    // Update payment status to held in escrow
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'HELD_IN_ESCROW',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        paidAt: new Date(),
      },
    });

    // Update customer wallet transaction
    const customerWallet = await prisma.wallet.findUnique({
      where: { userId: payment.booking.customerId },
    });

    if (customerWallet) {
      await prisma.walletTransaction.create({
        data: {
          walletId: customerWallet.id,
          paymentId: payment.id,
          amount: -payment.amount,
          type: 'DEBIT',
          description: `Payment for booking #${payment.booking.bookingNumber}`,
          balanceBefore: customerWallet.balance,
          balanceAfter: customerWallet.balance - payment.amount,
        },
      });
    }

    // Update provider wallet pending balance
    const providerWallet = await prisma.wallet.findUnique({
      where: { userId: payment.booking.provider.userId },
    });

    if (providerWallet) {
      await prisma.wallet.update({
        where: { id: providerWallet.id },
        data: {
          pendingBalance: { increment: payment.providerAmount },
        },
      });
    }

    // Update booking status based on payment type
    if (payment.paymentType === 'VISIT_CHARGE') {
      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'ON_THE_WAY' },
      });
    } else if (payment.paymentType === 'SERVICE_CHARGE') {
      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: { 
          status: 'COMPLETED',
          customerApprovedPrice: true,
        },
      });
    }

    res.json({
      success: true,
      message: 'Payment verified successfully. Funds held in escrow.',
      data: updatedPayment,
    });
  } catch (error) {
    console.error('Verify Razorpay payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify payment',
    });
  }
};

// Razorpay Webhook Handler
export const razorpayWebhook = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { event, payload } = req.body;

    console.log(`📥 Razorpay webhook received: ${event}`);

    switch (event) {
      case 'payment.captured':
        const paymentEntity = payload.payment.entity;
        const orderId = paymentEntity.order_id;

        // Find and update payment
        const payment = await prisma.payment.findFirst({
          where: { razorpayOrderId: orderId },
        });

        if (payment && payment.status === 'PENDING') {
          await prisma.payment.update({
            where: { id: payment.id },
            data: {
              status: 'HELD_IN_ESCROW',
              razorpayPaymentId: paymentEntity.id,
              paidAt: new Date(),
            },
          });
          console.log(`✅ Payment ${payment.paymentNumber} captured via webhook`);
        }
        break;

      case 'payment.failed':
        const failedPaymentEntity = payload.payment.entity;
        const failedOrderId = failedPaymentEntity.order_id;

        const failedPayment = await prisma.payment.findFirst({
          where: { razorpayOrderId: failedOrderId },
        });

        if (failedPayment) {
          await prisma.payment.update({
            where: { id: failedPayment.id },
            data: {
              status: 'FAILED',
              razorpayPaymentId: failedPaymentEntity.id,
            },
          });
          console.log(`❌ Payment ${failedPayment.paymentNumber} failed via webhook`);
        }
        break;

      case 'refund.processed':
        console.log('💸 Refund processed:', payload.refund?.entity?.id);
        break;

      default:
        console.log(`Unhandled webhook event: ${event}`);
    }

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};
