import { Router, Request, Response, NextFunction } from 'express';
import { Batch, Course } from '@menticx/db';
import { UserRole, successResponse, errorResponse, paginate } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { z } from 'zod';

const router: Router = Router();
router.use(tenantGuard);

const CreateBatchSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(5000).optional(),
  price: z.number().min(0).default(0),
  currency: z.enum(['inr', 'usd']).default('inr'),
  tags: z.array(z.string()).max(10).default([]),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  language: z.string().default('en'),
  whatYouLearn: z.array(z.string()).default([]),
  thumbnailUrl: z.string().url().optional(),
  discountPrice: z.number().min(0).nullable().optional(),
  discountStartDate: z.string().nullable().optional(),
  discountEndDate: z.string().nullable().optional(),
});

const AddCourseToBatchSchema = z.object({
  courseId: z.string().min(1),
  expiryDays: z.number().int().min(1).nullable().optional(),
});

/**
 * GET /api/batches
 * List batches. Owners see all their batches; students see published ones.
 */
router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, parseInt(req.query.limit as string) || 12);
    const skip = (page - 1) * limit;

    const mine = req.query.mine === 'true';
    const filter: Record<string, unknown> = { tenant_id: req.tenantId };

    if (mine && req.userRole === UserRole.ACADEMY_OWNER) {
      if (req.userId) filter.createdBy = req.userId;
    } else {
      filter.isPublished = true;
    }

    const [batches, total] = await Promise.all([
      Batch.find(filter)
        .populate({
          path: 'courses.courseId',
          select: 'title thumbnailUrl price level enrollmentCount isPublished teacherId subjectIds',
          populate: [
            {
              path: 'teacherId',
              select: 'name designation avatarUrl'
            },
            {
              path: 'subjectIds',
              select: 'title order duration isFree videoStatus'
            }
          ]
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Batch.countDocuments(filter),
    ]);

    res.json(successResponse(paginate(batches, total, page, limit)));
  } catch (err) { next(err); }
});

/**
 * GET /api/batches/:id
 */
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, tenant_id: req.tenantId })
      .populate({
        path: 'courses.courseId',
        select: 'title thumbnailUrl price level enrollmentCount description isPublished subjectIds teacherId',
        populate: [
          {
            path: 'teacherId',
            select: 'name designation bio avatarUrl'
          },
          {
            path: 'subjectIds',
            select: 'title order duration isFree videoStatus'
          }
        ]
      });

    if (!batch) {
      res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND'));
      return;
    }
    res.json(successResponse(batch));
  } catch (err) { next(err); }
});

/**
 * POST /api/batches
 * Create a new batch (Academy Owner)
 */
router.post('/', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreateBatchSchema.parse(req.body);
    const batch = await Batch.create({ ...body, tenant_id: req.tenantId, createdBy: req.userId });
    res.status(201).json(successResponse(batch, 'Batch created'));
  } catch (err) { next(err); }
});

/**
 * PUT /api/batches/:id
 * Update batch metadata
 */
router.put('/:id', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = CreateBatchSchema.partial().parse(req.body);
    const batch = await Batch.findOneAndUpdate(
      { _id: req.params.id, tenant_id: req.tenantId, createdBy: req.userId },
      { $set: body },
      { new: true, runValidators: true }
    );
    if (!batch) { res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND')); return; }
    res.json(successResponse(batch, 'Batch updated'));
  } catch (err) { next(err); }
});

/**
 * PATCH /api/batches/:id/publish
 */
router.patch('/:id/publish', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { isPublished } = req.body as { isPublished: boolean };
    const batch = await Batch.findOneAndUpdate(
      { _id: req.params.id, tenant_id: req.tenantId },
      { $set: { isPublished } },
      { new: true }
    );
    if (!batch) { res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND')); return; }
    res.json(successResponse(batch, `Batch ${isPublished ? 'published' : 'unpublished'}`));
  } catch (err) { next(err); }
});

/**
 * POST /api/batches/:id/courses
 * Add a course to a batch
 */
router.post('/:id/courses', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courseId, expiryDays } = AddCourseToBatchSchema.parse(req.body);

    // Verify course belongs to this tenant
    const course = await Course.findOne({ _id: courseId, tenant_id: req.tenantId });
    if (!course) { res.status(404).json(errorResponse('Course not found', 'NOT_FOUND')); return; }

    const batch = await Batch.findOne({ _id: req.params.id, tenant_id: req.tenantId, createdBy: req.userId });
    if (!batch) { res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND')); return; }

    // Prevent duplicate
    const already = batch.courses.some((c: any) => c.courseId.toString() === courseId);
    if (already) {
      res.status(409).json(errorResponse('Course already in this batch', 'DUPLICATE'));
      return;
    }

    batch.courses.push({ courseId: course._id as any, addedAt: new Date(), expiryDays: expiryDays ?? undefined });
    await batch.save();

    await batch.populate('courses.courseId', 'title thumbnailUrl price level enrollmentCount isPublished');
    res.json(successResponse(batch, 'Course added to batch'));
  } catch (err) { next(err); }
});

/**
 * DELETE /api/batches/:id/courses/:courseId
 * Remove a course from a batch
 */
router.delete('/:id/courses/:courseId', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const batch = await Batch.findOneAndUpdate(
      { _id: req.params.id, tenant_id: req.tenantId, createdBy: req.userId },
      { $pull: { courses: { courseId: req.params.courseId } } },
      { new: true }
    ).populate('courses.courseId', 'title thumbnailUrl price level enrollmentCount isPublished');

    if (!batch) { res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND')); return; }
    res.json(successResponse(batch, 'Course removed from batch'));
  } catch (err) { next(err); }
});

/**
 * DELETE /api/batches/:id
 */
router.delete('/:id', authenticate, authorize(UserRole.ACADEMY_OWNER), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const batch = await Batch.findOneAndDelete({ _id: req.params.id, tenant_id: req.tenantId, createdBy: req.userId });
    if (!batch) { res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND')); return; }
    res.json(successResponse(null, 'Batch deleted'));
  } catch (err) { next(err); }
});

export default router;
