import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

// Get all providers (for verification)
export const getAllProviders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '20' } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status) {
      where.verificationStatus = status;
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
              phone: true,
              email: true,
              city: true,
              state: true,
              status: true,
              createdAt: true,
            },
          },
          services: {
            include: {
              serviceType: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.provider.count({ where }),
    ]);

    res.json({
      success: true,
      data: providers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get all providers error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch providers',
    });
  }
};

// Verify provider
export const verifyProvider = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const adminId = req.user?.id;
    const { providerId } = req.params;
    const { action, rejectionReason } = req.body;

    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
    });

    if (!provider) {
      res.status(404).json({
        success: false,
        error: 'Provider not found',
      });
      return;
    }

    if (action === 'approve') {
      await prisma.provider.update({
        where: { id: providerId },
        data: {
          verificationStatus: 'VERIFIED',
          verifiedAt: new Date(),
          verifiedBy: adminId,
        },
      });

      res.json({
        success: true,
        message: 'Provider verified successfully',
      });
    } else if (action === 'reject') {
      await prisma.provider.update({
        where: { id: providerId },
        data: {
          verificationStatus: 'REJECTED',
          rejectionReason,
        },
      });

      res.json({
        success: true,
        message: 'Provider verification rejected',
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid action',
      });
    }
  } catch (error) {
    console.error('Verify provider error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify provider',
    });
  }
};

// Ban/Suspend user
export const updateUserStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { status, reason } = req.body;

    if (!['ACTIVE', 'SUSPENDED', 'BANNED'].includes(status)) {
      res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
      return;
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        status: true,
      },
    });

    res.json({
      success: true,
      message: `User ${status.toLowerCase()} successfully`,
      data: user,
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user status',
    });
  }
};

// Get all disputes
export const getDisputes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '20' } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [disputes, total] = await Promise.all([
      prisma.dispute.findMany({
        where,
        include: {
          booking: {
            include: {
              customer: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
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
                    },
                  },
                },
              },
              serviceType: true,
            },
          },
          raisedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.dispute.count({ where }),
    ]);

    res.json({
      success: true,
      data: disputes,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get disputes error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch disputes',
    });
  }
};

// Resolve dispute
export const resolveDispute = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const adminId = req.user?.id;
    const { disputeId } = req.params;
    const { resolution, status } = req.body;

    const validStatuses = [
      'RESOLVED_CUSTOMER_FAVOR',
      'RESOLVED_PROVIDER_FAVOR',
      'CLOSED',
    ];

    if (!validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
      return;
    }

    const dispute = await prisma.dispute.update({
      where: { id: disputeId },
      data: {
        status,
        resolution,
        resolvedAt: new Date(),
        resolvedBy: adminId,
      },
    });

    res.json({
      success: true,
      message: 'Dispute resolved successfully',
      data: dispute,
    });
  } catch (error) {
    console.error('Resolve dispute error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to resolve dispute',
    });
  }
};

// Get admin analytics
export const getAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    const [
      totalUsers,
      totalProviders,
      verifiedProviders,
      totalBookings,
      completedBookings,
      monthlyBookings,
      totalRevenue,
      monthlyRevenue,
      activeDisputes,
      pendingVerifications,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.provider.count(),
      prisma.provider.count({ where: { verificationStatus: 'VERIFIED' } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'COMPLETED' } }),
      prisma.booking.count({
        where: {
          createdAt: { gte: thisMonth },
        },
      }),
      prisma.payment.aggregate({
        where: { status: 'RELEASED' },
        _sum: { platformFee: true },
      }),
      prisma.payment.aggregate({
        where: {
          status: 'RELEASED',
          releasedAt: { gte: thisMonth },
        },
        _sum: { platformFee: true },
      }),
      prisma.dispute.count({ where: { status: 'OPEN' } }),
      prisma.provider.count({ where: { verificationStatus: 'PENDING' } }),
    ]);

    // Service category distribution
    const categoryStats = await prisma.booking.groupBy({
      by: ['serviceTypeId'],
      _count: { id: true },
    });

    const serviceTypes = await prisma.serviceType.findMany();
    const categoryDistribution = categoryStats.map((stat: { serviceTypeId: string; _count: { id: number } }) => {
      const service = serviceTypes.find((s: { id: string }) => s.id === stat.serviceTypeId);
      return {
        category: service?.name || 'Unknown',
        count: stat._count.id,
      };
    });

    // City distribution
    const cityStats = await prisma.user.groupBy({
      by: ['city'],
      where: { status: 'ACTIVE' },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          providers: totalProviders,
          verifiedProviders,
        },
        bookings: {
          total: totalBookings,
          completed: completedBookings,
          thisMonth: monthlyBookings,
          completionRate: totalBookings > 0 ? (completedBookings / totalBookings * 100).toFixed(1) : 0,
        },
        revenue: {
          total: totalRevenue._sum.platformFee || 0,
          thisMonth: monthlyRevenue._sum.platformFee || 0,
        },
        issues: {
          activeDisputes,
          pendingVerifications,
        },
        categoryDistribution,
        cityDistribution: cityStats,
      },
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics',
    });
  }
};

// Manage service categories
export const getServiceCategories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const services = await prisma.serviceType.findMany({
      orderBy: { name: 'asc' },
    });

    res.json({
      success: true,
      data: services,
    });
  } catch (error) {
    console.error('Get service categories error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch service categories',
    });
  }
};

// Update service category
export const updateServiceCategory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { serviceId } = req.params;
    const { name, description, icon, isActive } = req.body;

    const service = await prisma.serviceType.update({
      where: { id: serviceId },
      data: { name, description, icon, isActive },
    });

    res.json({
      success: true,
      message: 'Service category updated',
      data: service,
    });
  } catch (error) {
    console.error('Update service category error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update service category',
    });
  }
};

// Get/Update platform settings
export const getPlatformSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    let settings = await prisma.adminSettings.findFirst();
    
    if (!settings) {
      settings = await prisma.adminSettings.create({
        data: {
          platformCommission: 10,
          minWithdrawal: 100,
          maxWithdrawal: 50000,
        },
      });
    }

    res.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    console.error('Get platform settings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch settings',
    });
  }
};

export const updatePlatformSettings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { platformCommission, minWithdrawal, maxWithdrawal } = req.body;

    let settings = await prisma.adminSettings.findFirst();
    
    if (settings) {
      settings = await prisma.adminSettings.update({
        where: { id: settings.id },
        data: { platformCommission, minWithdrawal, maxWithdrawal },
      });
    } else {
      settings = await prisma.adminSettings.create({
        data: { platformCommission, minWithdrawal, maxWithdrawal },
      });
    }

    res.json({
      success: true,
      message: 'Settings updated',
      data: settings,
    });
  } catch (error) {
    console.error('Update platform settings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update settings',
    });
  }
};
