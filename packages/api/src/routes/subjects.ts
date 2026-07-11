import { Router, Request, Response, NextFunction } from 'express';
import { Subject } from '@menticx/db';
import { CreateSubjectSchema, UserRole, successResponse, errorResponse } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';

const router: Router = Router();
router.use(tenantGuard);

router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courseId } = req.query as { courseId: string };
    const isOwner = req.userRole === UserRole.ACADEMY_OWNER;

    const filter: Record<string, unknown> = { tenant_id: req.tenantId };
    if (courseId) filter.courseId = courseId;
    if (!isOwner) filter.isPublished = true;

    const subjects = await Subject.find(filter)
      .sort({ order: 1 })
      .select(isOwner ? '' : '-s3RawKey -mediaConvertJobId');

    res.json(successResponse(subjects));
  } catch (err) { next(err); }
});

router.post('/', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateSubjectSchema.parse(req.body);
      const subject = await Subject.create({ ...body, tenant_id: req.tenantId });

      // Add subject to course's subjectIds
      const { Course } = await import('@menticx/db');
      await Course.findByIdAndUpdate(body.courseId, {
        $push: { subjectIds: subject._id },
      });

      res.status(201).json(successResponse(subject, 'Subject created'));
    } catch (err) { next(err); }
  }
);

router.put('/:id', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateSubjectSchema.partial().parse(req.body);
      const subject = await Subject.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId },
        { $set: body },
        { new: true }
      );
      if (!subject) { res.status(404).json(errorResponse('Subject not found', 'NOT_FOUND')); return; }
      res.json(successResponse(subject, 'Subject updated'));
    } catch (err) { next(err); }
  }
);

router.delete('/:id', authenticate, authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const subject = await Subject.findOneAndDelete({ _id: req.params.id, tenant_id: req.tenantId });
      if (!subject) { res.status(404).json(errorResponse('Subject not found', 'NOT_FOUND')); return; }
      res.json(successResponse(null, 'Subject deleted'));
    } catch (err) { next(err); }
  }
);

export default router;
