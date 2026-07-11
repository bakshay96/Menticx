import { Router, Request, Response, NextFunction } from 'express';
import { Tenant, User, Order, Course } from '@menticx/db';
import { OrderStatus, UserRole, SubscriptionPlan, successResponse, errorResponse } from '@menticx/shared';
import { authenticate, authorize } from '../middleware/auth';

// NOTE: Platform Admin routes use a special header 'x-admin-key'
// In production, this should be an admin JWT or API key verified via a dedicated auth system.

const router: Router = Router();

function adminAuthGuard(req: Request, res: Response, next: NextFunction): void {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.PLATFORM_ADMIN_KEY) {
    res.status(403).json({ success: false, error: 'Unauthorized', code: 'FORBIDDEN' });
    return;
  }
  next();
}

// GET /api/admin/tenants — List all academies
router.get('/tenants', adminAuthGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [tenants, total] = await Promise.all([
      Tenant.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('ownerId', 'name email'),
      Tenant.countDocuments(),
    ]);

    res.json(successResponse({ tenants, total, page, limit }));
  } catch (err) { next(err); }
});

// PATCH /api/admin/tenants/:id/suspend — Suspend/activate a tenant
router.patch('/tenants/:id/suspend', adminAuthGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { isActive } = req.body as { isActive: boolean };
      const tenant = await Tenant.findByIdAndUpdate(req.params.id, { isActive }, { new: true });
      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }
      res.json(successResponse(tenant, `Tenant ${isActive ? 'activated' : 'suspended'}`));
    } catch (err) { next(err); }
  }
);

// PATCH /api/admin/tenants/:id/plan — Change subscription plan
router.patch('/tenants/:id/plan', adminAuthGuard,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { plan, maxCourses, maxStudents, storageQuotaBytes, expiresAt } = req.body as {
        plan: SubscriptionPlan;
        maxCourses: number;
        maxStudents: number;
        storageQuotaBytes: number;
        expiresAt?: string;
      };

      const tenant = await Tenant.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            subscriptionPlan: plan,
            maxCourses,
            maxStudents,
            storageQuotaBytes,
            subscriptionExpiresAt: expiresAt ? new Date(expiresAt) : undefined,
          },
        },
        { new: true }
      );

      if (!tenant) { res.status(404).json(errorResponse('Tenant not found')); return; }
      res.json(successResponse(tenant, 'Subscription plan updated'));
    } catch (err) { next(err); }
  }
);

// GET /api/admin/stats — Platform-wide stats
router.get('/stats', adminAuthGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [totalTenants, activeTenants, totalStudents, completedOrders] = await Promise.all([
      Tenant.countDocuments(),
      Tenant.countDocuments({ isActive: true }),
      User.countDocuments({ role: UserRole.STUDENT }),
      Order.aggregate([
        { $match: { status: OrderStatus.COMPLETED } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' }, totalPlatformFee: { $sum: '$platformFee' }, count: { $sum: 1 } } },
      ]),
    ]);

    const revenueStats = completedOrders[0] || { totalRevenue: 0, totalPlatformFee: 0, count: 0 };

    res.json(successResponse({
      totalTenants,
      activeTenants,
      totalStudents,
      totalOrders: revenueStats.count,
      totalRevenue: revenueStats.totalRevenue,
      platformEarnings: revenueStats.totalPlatformFee,
    }));
  } catch (err) { next(err); }
});

export default router;
