import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

// Create review
export const createReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const { bookingId, rating, comment, punctualityRating, qualityRating, behaviorRating } = req.body;

    // Validate rating
    if (rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5',
      });
      return;
    }

    // Get booking
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        customerId,
      },
      include: {
        review: true,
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

    if (booking.status !== 'COMPLETED') {
      res.status(400).json({
        success: false,
        error: 'Can only review completed bookings',
      });
      return;
    }

    if (booking.review) {
      res.status(400).json({
        success: false,
        error: 'You have already reviewed this booking',
      });
      return;
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        bookingId,
        customerId: customerId!,
        providerId: booking.providerId,
        rating,
        comment,
        punctualityRating,
        qualityRating,
        behaviorRating,
      },
    });

    // Update provider rating
    const allReviews = await prisma.review.findMany({
      where: {
        providerId: booking.providerId,
        isVisible: true,
      },
      select: { rating: true },
    });

    const averageRating = allReviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / allReviews.length;

    await prisma.provider.update({
      where: { id: booking.providerId },
      data: {
        averageRating,
        totalReviews: allReviews.length,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit review',
    });
  }
};

// Get provider reviews
export const getProviderReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { providerId } = req.params;
    const { page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          providerId,
          isVisible: true,
        },
        include: {
          customer: {
            select: {
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          booking: {
            select: {
              serviceType: true,
              completedAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.review.count({
        where: {
          providerId,
          isVisible: true,
        },
      }),
    ]);

    // Calculate rating distribution
    const distribution = await prisma.review.groupBy({
      by: ['rating'],
      where: {
        providerId,
        isVisible: true,
      },
      _count: { rating: true },
    });

    const ratingDistribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    distribution.forEach((d: { rating: number; _count: { rating: number } }) => {
      ratingDistribution[d.rating as keyof typeof ratingDistribution] = d._count.rating;
    });

    res.json({
      success: true,
      data: {
        reviews,
        ratingDistribution,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get provider reviews error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
    });
  }
};

// Get customer's given reviews
export const getCustomerReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const { page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { customerId },
        include: {
          provider: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  avatar: true,
                },
              },
            },
          },
          booking: {
            select: {
              serviceType: true,
              completedAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.review.count({ where: { customerId } }),
    ]);

    res.json({
      success: true,
      data: reviews,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get customer reviews error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
    });
  }
};
