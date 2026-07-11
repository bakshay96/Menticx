import { Router, Request, Response, NextFunction } from 'express';
import { Course, Order, Query, User } from '@menticx/db';
import {
  CreateCourseSchema,
  UserRole,
  OrderStatus,
  successResponse,
  errorResponse,
  paginate,
} from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';

const router: Router = Router();

// Apply tenantGuard to all course routes
router.use(tenantGuard);

/**
 * GET /api/courses/stats
 * Teacher dashboard stats — courses, students, revenue, queries
 */
router.get('/stats', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalCourses, publishedCourses, openQueries, revenueAgg, monthlyRevenueAgg, totalStudents] = await Promise.all([
      Course.countDocuments({ tenant_id: req.tenantId }),
      Course.countDocuments({ tenant_id: req.tenantId, isPublished: true }),
      Query.countDocuments({ tenant_id: req.tenantId, status: 'open' }),
      Order.aggregate([
        { $match: { tenant_id: req.tenantId, status: OrderStatus.COMPLETED } },
        { $group: { _id: null, total: { $sum: '$teacherEarnings' } } },
      ]),
      Order.aggregate([
        { $match: { tenant_id: req.tenantId, status: OrderStatus.COMPLETED, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$teacherEarnings' } } },
      ]),
      User.countDocuments({ tenant_id: req.tenantId, role: UserRole.STUDENT }),
    ]);

    res.json(successResponse({
      totalCourses,
      publishedCourses,
      openQueries,
      totalRevenue: revenueAgg[0]?.total ?? 0,
      monthlyRevenue: monthlyRevenueAgg[0]?.total ?? 0,
      totalStudents,
    }));
  } catch (err) { next(err); }
});

/**
 * GET /api/courses
 * List published courses for this tenant (public — students browsing)
 * If ?mine=true is passed and user is academy_owner → returns ALL their courses (incl. drafts)
 */
router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, parseInt(req.query.limit as string) || 12);
    const skip = (page - 1) * limit;

    const mine = req.query.mine === 'true';
    const filter: Record<string, unknown> = { tenant_id: req.tenantId };

    // Owner fetching their own courses: skip isPublished filter
    if (mine && req.userRole === UserRole.ACADEMY_OWNER) {
      if (req.userId) filter.createdBy = req.userId;
    } else {
      filter.isPublished = true;
    }

    if (req.query.tag) filter.tags = req.query.tag;
    if (req.query.level) filter.level = req.query.level;

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-subjectIds'),
      Course.countDocuments(filter),
    ]);

    res.json(successResponse(paginate(courses, total, page, limit)));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/courses/enrolled
 * Get all courses the logged in student is enrolled in
 */
router.get(
  '/enrolled',
  authenticate,
  authorize(UserRole.STUDENT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.userId)
        .populate({
          path: 'enrolledCourseIds',
          select: 'title description price level language tags subjectIds enrollmentCount'
        });

      if (!user) {
        res.status(404).json(errorResponse('User not found'));
        return;
      }

      const enrollments = (user.enrolledCourseIds || []).map((course: any) => {
        if (!course) return null;
        return {
          course: {
            _id: course._id.toString(),
            title: course.title,
            description: course.description,
            thumbnailUrl: course.thumbnailUrl || '',
          },
          progressPercent: 0,
          completedSubjects: 0,
          totalSubjects: course.subjectIds?.length ?? 0,
        };
      }).filter(Boolean);

      res.json(successResponse(enrollments));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/courses/:id
 * Course detail page (public)
 */
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isOwner = req.userRole === UserRole.ACADEMY_OWNER;
    const filter: Record<string, unknown> = {
      _id: req.params.id,
      tenant_id: req.tenantId,
    };
    // Non-owners can only see published courses
    if (!isOwner) filter.isPublished = true;

    const course = await Course.findOne(filter)
      .populate('subjectIds', 'title order duration isFree isPublished videoStatus description')
      .populate('teacherId', 'name designation bio avatarUrl');

    if (!course) {
      res.status(404).json(errorResponse('Course not found', 'NOT_FOUND'));
      return;
    }

    res.json(successResponse(course));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/courses
 * Create a new course (Academy Owner only)
 */
router.post(
  '/',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateCourseSchema.parse(req.body);

      // Check tenant course limit
      const tenant = req.tenant!;
      const courseCount = await Course.countDocuments({ tenant_id: req.tenantId });
      if (courseCount >= tenant.maxCourses) {
        res.status(403).json(
          errorResponse(
            `Course limit reached (${tenant.maxCourses}). Upgrade your plan to add more.`,
            'PLAN_LIMIT_EXCEEDED'
          )
        );
        return;
      }

      const course = await Course.create({
        ...body,
        tenant_id: req.tenantId,
        createdBy: req.userId,
      });

      res.status(201).json(successResponse(course, 'Course created'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/courses/:id
 * Update a course (Academy Owner only)
 */
router.put(
  '/:id',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateCourseSchema.partial().parse(req.body);

      const course = await Course.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId, createdBy: req.userId },
        { $set: body },
        { new: true, runValidators: true }
      );

      if (!course) {
        res.status(404).json(errorResponse('Course not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(course, 'Course updated'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/courses/:id/publish
 * Publish or unpublish a course
 */
router.patch(
  '/:id/publish',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { isPublished } = req.body as { isPublished: boolean };

      const course = await Course.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId },
        { $set: { isPublished } },
        { new: true }
      );

      if (!course) {
        res.status(404).json(errorResponse('Course not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(course, `Course ${isPublished ? 'published' : 'unpublished'}`));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/courses/:id
 * Delete a course (Academy Owner only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const course = await Course.findOneAndDelete({
        _id: req.params.id,
        tenant_id: req.tenantId,
        createdBy: req.userId,
      });

      if (!course) {
        res.status(404).json(errorResponse('Course not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(null, 'Course deleted'));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
