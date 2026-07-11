import { Router, Request, Response, NextFunction } from 'express';
import { Subject, Course } from '@menticx/db';
import { CreateSubjectSchema, UserRole, successResponse, errorResponse } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import {
  generateUploadPresignedUrl,
  triggerHLSTranscode,
  generateSignedHLSUrl,
} from '../services/s3';

const router: Router = Router();
router.use(tenantGuard);

/**
 * GET /api/videos/upload-url
 * Generate a pre-signed S3 URL for video upload (teacher only)
 */
router.get(
  '/upload-url',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { fileName, contentType } = req.query as Record<string, string>;

      if (!fileName || !contentType) {
        res.status(400).json(errorResponse('fileName and contentType are required'));
        return;
      }

      if (!contentType.startsWith('video/')) {
        res.status(400).json(errorResponse('Only video files are allowed'));
        return;
      }

      const { uploadUrl, s3Key } = await generateUploadPresignedUrl({
        tenantId: req.tenantId!,
        fileName,
        contentType,
        prefix: 'raw',
      });

      res.json(successResponse({ uploadUrl, s3Key }));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/videos/transcode
 * Trigger HLS transcoding after S3 upload completes
 */
router.post(
  '/transcode',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { subjectId, s3RawKey } = req.body as { subjectId: string; s3RawKey: string };

      const subject = await Subject.findOne({
        _id: subjectId,
        tenant_id: req.tenantId,
      });

      if (!subject) {
        res.status(404).json(errorResponse('Subject not found', 'NOT_FOUND'));
        return;
      }

      // Update status to processing
      await Subject.findByIdAndUpdate(subjectId, {
        s3RawKey,
        videoStatus: 'processing',
      });

      const jobId = await triggerHLSTranscode({
        s3RawKey,
        tenantId: req.tenantId!,
        subjectId,
      });

      await Subject.findByIdAndUpdate(subjectId, { mediaConvertJobId: jobId });

      res.json(successResponse({ jobId }, 'Video transcoding started'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/videos/mediaconvert-callback
 * Called by AWS EventBridge when MediaConvert job completes
 */
router.post(
  '/mediaconvert-callback',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { detail } = req.body as {
        detail: { status: string; jobId: string; outputGroupDetails: unknown[] };
      };

      if (detail.status === 'COMPLETE') {
        const subject = await Subject.findOne({ mediaConvertJobId: detail.jobId });
        if (subject) {
          const hlsKey = `hls/${subject.tenant_id}/${subject._id}/index.m3u8`;
          await Subject.findByIdAndUpdate(subject._id, {
            videoStatus: 'ready',
            hlsUrl: hlsKey,  // store S3 key; sign at request time
          });
        }
      } else if (detail.status === 'ERROR') {
        await Subject.findOneAndUpdate(
          { mediaConvertJobId: detail.jobId },
          { videoStatus: 'failed' }
        );
      }

      res.json({ received: true });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/videos/:subjectId/stream
 * Returns a signed CloudFront HLS URL for the student to play
 * Student must be enrolled in the course
 */
router.get(
  '/:subjectId/stream',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const subject = await Subject.findOne({
        _id: req.params.subjectId,
        tenant_id: req.tenantId,
      });

      if (!subject || !subject.hlsUrl) {
        res.status(404).json(errorResponse('Video not available', 'NOT_FOUND'));
        return;
      }

      // Free lessons are accessible without enrollment check
      if (!subject.isFree && req.userRole !== UserRole.ACADEMY_OWNER) {
        const { User } = await import('@menticx/db');
        const user = await User.findById(req.userId).select('enrolledCourseIds');
        const enrolled = user?.enrolledCourseIds
          .map(String)
          .includes(subject.courseId.toString());

        if (!enrolled) {
          res.status(403).json(
            errorResponse('Please enroll in this course to watch this video', 'NOT_ENROLLED')
          );
          return;
        }
      }

      // Generate signed CloudFront URL (4-hour expiry)
      const signedUrl = generateSignedHLSUrl({ s3Key: subject.hlsUrl });

      res.json(
        successResponse({
          streamUrl: signedUrl,
          duration: subject.duration,
          title: subject.title,
        })
      );
    } catch (err) {
      next(err);
    }
  }
);

export default router;
