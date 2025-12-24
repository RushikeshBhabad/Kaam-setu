import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { Prisma } from '@prisma/client';

type TimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

// Get provider profile
export const getProviderProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { providerId } = req.params;

    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            city: true,
            state: true,
            createdAt: true,
          },
        },
        services: {
          include: {
            serviceType: true,
          },
        },
        reviewsReceived: {
          where: { isVisible: true },
          include: {
            customer: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider not found',
      });
      return;
    }

    res.json({
      success: true,
      data: provider,
    });
  } catch (error) {
    console.error('Get provider profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch provider profile',
    });
  }
};

// Update provider profile
export const updateProviderProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { businessName, bio, experience, visitCharge, serviceRadius, serviceCategories } = req.body;

    // Get provider
    const provider = await prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider profile not found',
      });
      return;
    }

    // Update provider - ensure numeric fields are integers
    const updatedProvider = await prisma.provider.update({
      where: { id: provider.id },
      data: {
        businessName,
        bio,
        experience: experience !== undefined ? parseInt(experience, 10) : undefined,
        visitCharge: visitCharge !== undefined ? parseInt(visitCharge, 10) : undefined,
        serviceRadius: serviceRadius !== undefined ? parseInt(serviceRadius, 10) : undefined,
      },
    });

    // Update services if provided
    if (serviceCategories && Array.isArray(serviceCategories)) {
      // Delete existing services
      await prisma.providerService.deleteMany({
        where: { providerId: provider.id },
      });

      // Get service types for the categories
      const serviceTypes = await prisma.serviceType.findMany({
        where: { category: { in: serviceCategories } },
      });

      // Create new service associations
      await prisma.providerService.createMany({
        data: serviceTypes.map((st: { id: string }) => ({
          providerId: provider.id,
          serviceTypeId: st.id,
        })),
      });
    }

    const fullProvider = await prisma.provider.findUnique({
      where: { id: provider.id },
      include: {
        services: {
          include: {
            serviceType: true,
          },
        },
      },
    });

    res.json({
      success: true,
      message: 'Provider profile updated successfully',
      data: fullProvider,
    });
  } catch (error) {
    console.error('Update provider profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update provider profile',
    });
  }
};

// Get provider availability
export const getProviderAvailability = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { providerId } = req.params;
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date();
    const end = endDate ? new Date(endDate as string) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const availability = await prisma.providerAvailability.findMany({
      where: {
        providerId,
        date: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { date: 'asc' },
    });

    res.json({
      success: true,
      data: availability,
    });
  } catch (error) {
    console.error('Get provider availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch availability',
    });
  }
};

// Set provider availability
export const setProviderAvailability = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { availability } = req.body; // Array of { date, slots: [{ timeSlot, isAvailable }] }

    const provider = await prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider profile not found',
      });
      return;
    }

    // Process each date's availability
    for (const day of availability) {
      const date = new Date(day.date);
      
      for (const slot of day.slots) {
        await prisma.providerAvailability.upsert({
          where: {
            providerId_date_timeSlot: {
              providerId: provider.id,
              date,
              timeSlot: slot.timeSlot as TimeSlot,
            },
          },
          update: {
            isAvailable: slot.isAvailable,
          },
          create: {
            providerId: provider.id,
            date,
            timeSlot: slot.timeSlot as TimeSlot,
            isAvailable: slot.isAvailable,
          },
        });
      }
    }

    res.json({
      success: true,
      message: 'Availability updated successfully',
    });
  } catch (error) {
    console.error('Set provider availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update availability',
    });
  }
};

// Toggle provider online status
export const toggleOnlineStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { isAvailable } = req.body;

    const provider = await prisma.provider.update({
      where: { userId },
      data: {
        isAvailable,
        lastSeenAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: `You are now ${isAvailable ? 'online' : 'offline'}`,
      data: { isAvailable: provider.isAvailable },
    });
  } catch (error) {
    console.error('Toggle online status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update status',
    });
  }
};

// Get provider jobs/bookings
export const getProviderBookings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { status, page = '1', limit = '10' } = req.query;

    const provider = await prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider profile not found',
      });
      return;
    }

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { providerId: provider.id };
    if (status) {
      where.status = status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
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
          serviceType: true,
          chat: {
            select: {
              id: true,
            },
          },
          payments: {
            select: {
              id: true,
              status: true,
              paymentType: true,
              amount: true,
            },
          },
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
    console.error('Get provider bookings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bookings',
    });
  }
};

// Update booking status (for provider)
export const updateBookingStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { bookingId } = req.params;
    const { status, serviceCharge, cancelReason } = req.body;

    const provider = await prisma.provider.findUnique({
      where: { userId },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider profile not found',
      });
      return;
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        providerId: provider.id,
      },
    });

    if (!booking) {
      res.status(404).json({
        success: false,
        error: 'Booking not found',
      });
      return;
    }

    // Validate status transition
    const validTransitions: Record<string, string[]> = {
      PENDING: ['ACCEPTED', 'REJECTED'],
      ACCEPTED: ['ON_THE_WAY', 'CANCELLED'],
      ON_THE_WAY: ['WORK_STARTED', 'CANCELLED'],
      WORK_STARTED: ['WORK_COMPLETED'],
      WORK_COMPLETED: ['PAYMENT_PENDING'],
      PAYMENT_PENDING: ['COMPLETED'],
    };

    if (!validTransitions[booking.status]?.includes(status)) {
      res.status(400).json({
        success: false,
        error: `Cannot change status from ${booking.status} to ${status}`,
      });
      return;
    }

    const updateData: any = {
      status,
      statusHistory: [
        ...(booking.statusHistory as any[]),
        { status, timestamp: new Date().toISOString(), by: 'provider' },
      ],
    };

    if (status === 'ACCEPTED') {
      updateData.acceptedAt = new Date();
    } else if (status === 'WORK_STARTED') {
      updateData.startedAt = new Date();
    } else if (status === 'WORK_COMPLETED') {
      if (serviceCharge !== undefined) {
        updateData.serviceCharge = serviceCharge;
        updateData.totalAmount = booking.visitCharge + serviceCharge;
      }
    } else if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
      
      // Update provider stats
      await prisma.provider.update({
        where: { id: provider.id },
        data: {
          totalJobsCompleted: { increment: 1 },
        },
      });
    } else if (status === 'CANCELLED' || status === 'REJECTED') {
      updateData.cancelledAt = new Date();
      updateData.cancelReason = cancelReason;
      updateData.cancelledBy = 'provider';
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: updateData,
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        serviceType: true,
      },
    });

    res.json({
      success: true,
      message: `Booking status updated to ${status}`,
      data: updatedBooking,
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update booking status',
    });
  }
};

// Search providers (public)
export const searchProviders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      city,
      serviceCategory,
      minRating,
      maxVisitCharge,
      date,
      timeSlot,
      page = '1',
      limit = '10',
      sortBy = 'rating',
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Show all providers who are available (no verification check needed)
    const where: any = {
      isAvailable: true,
      user: {
        status: 'ACTIVE',
      },
    };

    if (city) {
      where.user = {
        ...where.user,
        city: { equals: city as string, mode: 'insensitive' },
      };
    }

    if (serviceCategory) {
      where.services = {
        some: {
          serviceType: {
            category: serviceCategory as string,
          },
        },
      };
    }

    if (minRating) {
      where.averageRating = { gte: parseFloat(minRating as string) };
    }

    if (maxVisitCharge) {
      where.visitCharge = { lte: parseInt(maxVisitCharge as string) };
    }

    // Sort options
    let orderBy: any = {};
    switch (sortBy) {
      case 'rating':
        orderBy = { averageRating: 'desc' };
        break;
      case 'price_low':
        orderBy = { visitCharge: 'asc' };
        break;
      case 'price_high':
        orderBy = { visitCharge: 'desc' };
        break;
      case 'experience':
        orderBy = { experience: 'desc' };
        break;
      case 'jobs':
        orderBy = { totalJobsCompleted: 'desc' };
        break;
      default:
        orderBy = { averageRating: 'desc' };
    }

    const [providers, total] = await Promise.all([
      prisma.provider.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
              city: true,
              state: true,
            },
          },
          services: {
            include: {
              serviceType: true,
            },
          },
        },
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.provider.count({ where }),
    ]);

    // If date and timeSlot provided, check availability
    let providersWithAvailability: any[] = providers;
    if (date && timeSlot) {
      const availabilityDate = new Date(date as string);
      const providerIds = providers.map((p: any) => p.id);
      const availabilities = await prisma.providerAvailability.findMany({
        where: {
          providerId: { in: providerIds },
          date: availabilityDate,
          timeSlot: timeSlot as TimeSlot,
          isAvailable: true,
        },
      });

      const availableProviderIds = new Set(availabilities.map((a: any) => a.providerId));
      providersWithAvailability = providers.map((p: any) => ({
        ...p,
        isSlotAvailable: availableProviderIds.has(p.id),
      }));
    }

    res.json({
      success: true,
      data: providersWithAvailability,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Search providers error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search providers',
    });
  }
};

// Get provider stats/dashboard
export const getProviderDashboard = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    const provider = await prisma.provider.findUnique({
      where: { userId },
      include: {
        user: {
          include: {
            wallet: true,
          },
        },
      },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider profile not found',
      });
      return;
    }

    // Get booking stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      pendingBookings,
      todayBookings,
      thisMonthEarnings,
      recentBookings,
    ] = await Promise.all([
      prisma.booking.count({
        where: {
          providerId: provider.id,
          status: 'PENDING',
        },
      }),
      prisma.booking.count({
        where: {
          providerId: provider.id,
          scheduledDate: today,
        },
      }),
      prisma.payment.aggregate({
        where: {
          booking: { providerId: provider.id },
          status: 'RELEASED',
          releasedAt: {
            gte: new Date(today.getFullYear(), today.getMonth(), 1),
          },
        },
        _sum: { providerAmount: true },
      }),
      prisma.booking.findMany({
        where: { providerId: provider.id },
        include: {
          customer: {
            select: {
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          serviceType: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    res.json({
      success: true,
      data: {
        provider: {
          ...provider,
          wallet: provider.user.wallet,
        },
        stats: {
          pendingBookings,
          todayBookings,
          thisMonthEarnings: thisMonthEarnings._sum.providerAmount || 0,
          totalJobsCompleted: provider.totalJobsCompleted,
          averageRating: provider.averageRating,
          totalReviews: provider.totalReviews,
        },
        recentBookings,
      },
    });
  } catch (error) {
    console.error('Get provider dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard',
    });
  }
};

// Upload ID proof for verification
export const uploadIdProof = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { idProofType, idProofUrl } = req.body;

    const provider = await prisma.provider.update({
      where: { userId },
      data: {
        idProofType,
        idProofUrl,
        verificationStatus: 'PENDING',
      },
    });

    res.json({
      success: true,
      message: 'ID proof uploaded successfully. Verification pending.',
      data: {
        verificationStatus: provider.verificationStatus,
      },
    });
  } catch (error) {
    console.error('Upload ID proof error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload ID proof',
    });
  }
};
