import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { generateBookingNumber } from '../utils/helpers';

type TimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

// Create a new booking
export const createBooking = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const {
      providerId,
      serviceTypeId,
      scheduledDate,
      timeSlot,
      problemTitle,
      problemDescription,
      serviceAddress,
      serviceCity,
      servicePincode,
    } = req.body;

    // Verify provider exists and is available
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
      include: {
        user: true,
        services: true,
      },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider not found',
      });
      return;
    }

    // Removed verification check - all providers can receive bookings

    if (!provider.isAvailable) {
      res.status(400).json({
        success: false,
        error: 'Provider is currently unavailable',
      });
      return;
    }

    // Check provider offers this service
    const offersService = provider.services.some((s: { serviceTypeId: string }) => s.serviceTypeId === serviceTypeId);
    if (!offersService) {
      res.status(400).json({
        success: false,
        error: 'Provider does not offer this service',
      });
      return;
    }

    // Check slot availability
    const bookingDate = new Date(scheduledDate);
    const existingBooking = await prisma.booking.findFirst({
      where: {
        providerId,
        scheduledDate: bookingDate,
        timeSlot: timeSlot as TimeSlot,
        status: {
          in: ['PENDING', 'ACCEPTED', 'ON_THE_WAY', 'WORK_STARTED'],
        },
      },
    });

    if (existingBooking) {
      res.status(400).json({
        success: false,
        error: 'This time slot is already booked',
      });
      return;
    }

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        bookingNumber: generateBookingNumber(),
        customerId: customerId!,
        providerId,
        serviceTypeId,
        scheduledDate: bookingDate,
        timeSlot: timeSlot as TimeSlot,
        problemTitle,
        problemDescription,
        serviceAddress,
        serviceCity,
        servicePincode,
        visitCharge: provider.visitCharge,
        status: 'PENDING',
        statusHistory: [
          { status: 'PENDING', timestamp: new Date().toISOString(), by: 'customer' },
        ],
      },
      include: {
        provider: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
          },
        },
        serviceType: true,
      },
    });

    // Create chat for this booking
    await prisma.chat.create({
      data: {
        bookingId: booking.id,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: booking,
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create booking',
    });
  }
};

// Get customer bookings
export const getCustomerBookings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const { status, page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { customerId };
    if (status) {
      where.status = status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          provider: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                  avatar: true,
                },
              },
            },
          },
          serviceType: true,
          chat: {
            select: {
              id: true,
            },
          },
          review: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.booking.count({ where }),
    ]);

    res.json({
      success: true,
      data: bookings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get customer bookings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bookings',
    });
  }
};

// Get single booking details
export const getBookingDetails = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { bookingId } = req.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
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
                phone: true,
                avatar: true,
              },
            },
          },
        },
        serviceType: true,
        chat: {
          include: {
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 50,
            },
          },
        },
        payments: true,
        review: true,
      },
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        error: 'Booking not found',
      });
      return;
    }

    // Verify user has access to this booking
    const isCustomer = booking.customerId === userId;
    const isProvider = booking.provider.userId === userId;

    if (!isCustomer && !isProvider && req.user?.role !== 'ADMIN') {
      res.status(403).json({
        success: false,
        error: 'Access denied',
      });
      return;
    }

    res.json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error('Get booking details error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch booking details',
    });
  }
};

// Cancel booking (customer)
export const cancelBooking = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const { bookingId } = req.params;
    const { cancelReason } = req.body;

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

    // Only allow cancellation for certain statuses
    if (!['PENDING', 'ACCEPTED'].includes(booking.status)) {
      res.status(400).json({
        success: false,
        error: 'Cannot cancel this booking at current stage',
      });
      return;
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason,
        cancelledBy: 'customer',
        statusHistory: [
          ...(booking.statusHistory as any[]),
          { status: 'CANCELLED', timestamp: new Date().toISOString(), by: 'customer', reason: cancelReason },
        ],
      },
    });

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      data: updatedBooking,
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cancel booking',
    });
  }
};

// Approve service charge (customer)
export const approveServiceCharge = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const { bookingId } = req.params;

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

    if (booking.status !== 'WORK_COMPLETED') {
      res.status(400).json({
        success: false,
        error: 'Service charge can only be approved after work completion',
      });
      return;
    }

    if (!booking.serviceCharge) {
      res.status(400).json({
        success: false,
        error: 'Service charge not yet set by provider',
      });
      return;
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        customerApprovedPrice: true,
        status: 'PAYMENT_PENDING',
        statusHistory: [
          ...(booking.statusHistory as any[]),
          { status: 'PAYMENT_PENDING', timestamp: new Date().toISOString(), by: 'customer' },
        ],
      },
    });

    res.json({
      success: true,
      message: 'Service charge approved. Please proceed to payment.',
      data: updatedBooking,
    });
  } catch (error) {
    console.error('Approve service charge error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to approve service charge',
    });
  }
};

// Get service types
export const getServiceTypes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const serviceTypes = await prisma.serviceType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });

    res.json({
      success: true,
      data: serviceTypes,
    });
  } catch (error) {
    console.error('Get service types error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch service types',
    });
  }
};
