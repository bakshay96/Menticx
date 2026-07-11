import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { User, Course } from '@menticx/db';
import { UserRole, successResponse, errorResponse } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';
import { z } from 'zod';

const router: Router = Router();
router.use(tenantGuard, authenticate, authorize(UserRole.ACADEMY_OWNER));

const InviteTeacherSchema = z.object({
  name: z.string().min(2).max(200),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  designation: z.string().max(100).optional(),
  bio: z.string().max(2000).optional(),
  phone: z.string().max(20).optional(),
  assignedCourseIds: z.array(z.string()).default([]),
});

const UpdateTeacherSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  designation: z.string().max(100).optional(),
  bio: z.string().max(2000).optional(),
  phone: z.string().max(20).optional(),
  isActive: z.boolean().optional(),
  assignedCourseIds: z.array(z.string()).optional(),
});

/**
 * GET /api/teachers
 * List all teachers for this academy
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
    const skip = (page - 1) * limit;

    const [teachers, total] = await Promise.all([
      User.find({ tenant_id: req.tenantId, role: UserRole.TEACHER })
        .populate('assignedCourseIds', 'title thumbnailUrl isPublished enrollmentCount price')
        .select('-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpires')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments({ tenant_id: req.tenantId, role: UserRole.TEACHER }),
    ]);

    res.json(successResponse({ teachers, total, page, limit }));
  } catch (err) { next(err); }
});

/**
 * GET /api/teachers/:id
 * Get a single teacher profile
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teacher = await User.findOne({
      _id: req.params.id,
      tenant_id: req.tenantId,
      role: UserRole.TEACHER,
    })
      .populate('assignedCourseIds', 'title thumbnailUrl isPublished enrollmentCount price level')
      .select('-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpires');

    if (!teacher) {
      res.status(404).json(errorResponse('Teacher not found', 'NOT_FOUND'));
      return;
    }

    res.json(successResponse(teacher));
  } catch (err) { next(err); }
});

/**
 * POST /api/teachers/invite
 * Academy owner invites/creates a new teacher account
 */
router.post('/invite', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = InviteTeacherSchema.parse(req.body);

    // Check duplicate email in this tenant
    const existing = await User.findOne({ tenant_id: req.tenantId, email: body.email });
    if (existing) {
      res.status(409).json(errorResponse('Email already registered in this academy', 'EMAIL_EXISTS'));
      return;
    }

    // Verify assigned courses belong to this tenant
    let assignedCourseIds: string[] = [];
    if (body.assignedCourseIds.length > 0) {
      const validCourses = await Course.find({
        _id: { $in: body.assignedCourseIds },
        tenant_id: req.tenantId,
      }).select('_id');
      assignedCourseIds = validCourses.map((c) => c._id.toString());
    }

    const passwordHash = await bcrypt.hash(body.password, 12);

    const teacher = await User.create({
      tenant_id: req.tenantId,
      email: body.email,
      name: body.name,
      passwordHash,
      role: UserRole.TEACHER,
      designation: body.designation,
      bio: body.bio,
      phone: body.phone,
      assignedCourseIds,
      invitedBy: req.userId,
      isActive: true,
    });

    const safe = await User.findById(teacher._id)
      .populate('assignedCourseIds', 'title thumbnailUrl isPublished')
      .select('-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpires');

    res.status(201).json(successResponse(safe, 'Teacher account created successfully'));
  } catch (err) { next(err); }
});

/**
 * PUT /api/teachers/:id
 * Update teacher details (name, designation, bio, phone, active status, assigned courses)
 */
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = UpdateTeacherSchema.parse(req.body);

    // Verify this teacher belongs to this tenant
    const teacher = await User.findOne({ _id: req.params.id, tenant_id: req.tenantId, role: UserRole.TEACHER });
    if (!teacher) {
      res.status(404).json(errorResponse('Teacher not found', 'NOT_FOUND'));
      return;
    }

    // If assignedCourseIds is being updated, validate all course IDs
    let assignedCourseIds = body.assignedCourseIds;
    if (assignedCourseIds && assignedCourseIds.length > 0) {
      const validCourses = await Course.find({
        _id: { $in: assignedCourseIds },
        tenant_id: req.tenantId,
      }).select('_id');
      assignedCourseIds = validCourses.map((c) => c._id.toString());
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          ...(body.name && { name: body.name }),
          ...(body.designation !== undefined && { designation: body.designation }),
          ...(body.bio !== undefined && { bio: body.bio }),
          ...(body.phone !== undefined && { phone: body.phone }),
          ...(body.isActive !== undefined && { isActive: body.isActive }),
          ...(assignedCourseIds !== undefined && { assignedCourseIds }),
        },
      },
      { new: true, runValidators: true }
    )
      .populate('assignedCourseIds', 'title thumbnailUrl isPublished enrollmentCount price level')
      .select('-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpires');

    res.json(successResponse(updated, 'Teacher updated'));
  } catch (err) { next(err); }
});

/**
 * PATCH /api/teachers/:id/courses
 * Assign or remove a specific course from a teacher
 */
router.patch('/:id/courses', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courseId, action } = req.body as { courseId: string; action: 'add' | 'remove' };

    if (!courseId || !['add', 'remove'].includes(action)) {
      res.status(400).json(errorResponse('courseId and action (add|remove) are required', 'VALIDATION_ERROR'));
      return;
    }

    const teacher = await User.findOne({ _id: req.params.id, tenant_id: req.tenantId, role: UserRole.TEACHER });
    if (!teacher) {
      res.status(404).json(errorResponse('Teacher not found', 'NOT_FOUND'));
      return;
    }

    // Verify course belongs to this tenant
    const course = await Course.findOne({ _id: courseId, tenant_id: req.tenantId });
    if (!course) {
      res.status(404).json(errorResponse('Course not found', 'NOT_FOUND'));
      return;
    }

    const update = action === 'add'
      ? { $addToSet: { assignedCourseIds: courseId } }
      : { $pull: { assignedCourseIds: courseId } };

    const updated = await User.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('assignedCourseIds', 'title thumbnailUrl isPublished enrollmentCount price level')
      .select('-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpires');

    res.json(successResponse(updated, `Course ${action === 'add' ? 'assigned to' : 'removed from'} teacher`));
  } catch (err) { next(err); }
});

/**
 * PATCH /api/teachers/:id/toggle-active
 * Activate or deactivate a teacher
 */
router.patch('/:id/toggle-active', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, tenant_id: req.tenantId, role: UserRole.TEACHER });
    if (!teacher) {
      res.status(404).json(errorResponse('Teacher not found', 'NOT_FOUND'));
      return;
    }

    teacher.isActive = !teacher.isActive;
    await teacher.save();

    res.json(successResponse({ isActive: teacher.isActive }, `Teacher ${teacher.isActive ? 'activated' : 'deactivated'}`));
  } catch (err) { next(err); }
});

/**
 * DELETE /api/teachers/:id
 * Permanently delete a teacher (hard delete — use deactivate instead for soft delete)
 */
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teacher = await User.findOneAndDelete({
      _id: req.params.id,
      tenant_id: req.tenantId,
      role: UserRole.TEACHER,
    });

    if (!teacher) {
      res.status(404).json(errorResponse('Teacher not found', 'NOT_FOUND'));
      return;
    }

    res.json(successResponse(null, 'Teacher account removed'));
  } catch (err) { next(err); }
});

export default router;
