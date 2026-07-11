import { Router, Request, Response, NextFunction } from 'express';
import { VideoProgress } from '@menticx/db';
import { UserRole, successResponse } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';
import { z } from 'zod';

const router: Router = Router();
router.use(tenantGuard, authenticate, authorize(UserRole.STUDENT));

const UpdateProgressSchema = z.object({
  subjectId: z.string(),
  courseId: z.string(),
  watchedSeconds: z.number().min(0),
  totalSeconds: z.number().min(0),
  qualityPreference: z.enum(['360p', '480p', '720p', '1080p', 'auto']).optional(),
});

// Upsert progress (called every 30s while video plays)
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = UpdateProgressSchema.parse(req.body);
    const completionPercent = body.totalSeconds > 0
      ? Number(((body.watchedSeconds / body.totalSeconds) * 100).toFixed(2))
      : 0;

    const progress = await VideoProgress.findOneAndUpdate(
      { tenant_id: req.tenantId, studentId: req.userId, subjectId: body.subjectId },
      {
        $set: {
          courseId: body.courseId,
          watchedSeconds: body.watchedSeconds,
          totalSeconds: body.totalSeconds,
          completionPercent,
          isCompleted: completionPercent >= 90,
          lastWatchedAt: new Date(),
          ...(body.qualityPreference && { qualityPreference: body.qualityPreference }),
          tenant_id: req.tenantId,
        },
      },
      { upsert: true, new: true }
    );

    res.json(successResponse(progress));
  } catch (err) { next(err); }
});

// Get progress for a course
router.get('/course/:courseId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const progresses = await VideoProgress.find({
      tenant_id: req.tenantId,
      studentId: req.userId,
      courseId: req.params.courseId,
    });
    res.json(successResponse(progresses));
  } catch (err) { next(err); }
});

export default router;
