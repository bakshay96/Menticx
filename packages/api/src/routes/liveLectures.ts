import { Router, Request, Response, NextFunction } from 'express';
import { LiveLecture } from '@menticx/db';
import { UserRole, successResponse, errorResponse } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';
import { z } from 'zod';

const router: Router = Router();
router.use(tenantGuard, authenticate);

const CreateLectureSchema = z.object({
  courseId: z.string(),
  title: z.string().min(3).max(300),
  description: z.string().max(5000).optional(),
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().int().min(15).default(60),
  meetUrl: z.string().url(),
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courseId, upcoming } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = { tenant_id: req.tenantId, isPublished: true };
    if (courseId) filter.courseId = courseId;
    if (upcoming === 'true') filter.scheduledAt = { $gte: new Date() };

    const lectures = await LiveLecture.find(filter)
      .populate('courseId', 'title')
      .sort({ scheduledAt: 1 });

    res.json(successResponse(lectures));
  } catch (err) { next(err); }
});

router.post('/', authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateLectureSchema.parse(req.body);
      const lecture = await LiveLecture.create({ ...body, tenant_id: req.tenantId });
      res.status(201).json(successResponse(lecture, 'Live lecture scheduled'));
    } catch (err) { next(err); }
  }
);

router.put('/:id', authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateLectureSchema.partial().parse(req.body);
      const lecture = await LiveLecture.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId },
        { $set: body },
        { new: true }
      );
      if (!lecture) { res.status(404).json(errorResponse('Lecture not found', 'NOT_FOUND')); return; }
      res.json(successResponse(lecture));
    } catch (err) { next(err); }
  }
);

// Add recording URL after live session ends
router.patch('/:id/recording', authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { recordingHlsUrl } = req.body as { recordingHlsUrl: string };
      const lecture = await LiveLecture.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId },
        { $set: { recordingHlsUrl } },
        { new: true }
      );
      if (!lecture) { res.status(404).json(errorResponse('Lecture not found', 'NOT_FOUND')); return; }
      res.json(successResponse(lecture, 'Recording URL saved'));
    } catch (err) { next(err); }
  }
);

export default router;
