import { Router, Request, Response, NextFunction } from 'express';
import { Query } from '@menticx/db';
import {
  CreateQuerySchema,
  ReplyQuerySchema,
  QueryStatus,
  UserRole,
  successResponse,
  errorResponse,
} from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';

const router: Router = Router();
router.use(tenantGuard, authenticate);

/**
 * GET /api/queries
 * Students: their own queries. Teachers: all queries for their academy.
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isOwner = req.userRole === UserRole.ACADEMY_OWNER;
    const { courseId, status } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = { tenant_id: req.tenantId };
    if (!isOwner) filter.studentId = req.userId;
    if (courseId) filter.courseId = courseId;
    if (status) filter.status = status;

    const queries = await Query.find(filter)
      .populate('studentId', 'name email avatarUrl')
      .populate('courseId', 'title')
      .sort({ updatedAt: -1 });

    res.json(successResponse(queries));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/queries
 * Student submits a doubt/query
 */
router.post(
  '/',
  authorize(UserRole.STUDENT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateQuerySchema.parse(req.body);

      const query = await Query.create({
        ...body,
        tenant_id: req.tenantId,
        studentId: req.userId,
        status: QueryStatus.OPEN,
      });

      res.status(201).json(successResponse(query, 'Query submitted successfully'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/queries/:id/reply
 * Teacher or student adds a reply (threaded conversation)
 */
router.post(
  '/:id/reply',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = ReplyQuerySchema.parse(req.body);
      const isOwner = req.userRole === UserRole.ACADEMY_OWNER;

      const filter: Record<string, unknown> = {
        _id: req.params.id,
        tenant_id: req.tenantId,
      };
      // Students can only reply to their own queries
      if (!isOwner) filter.studentId = req.userId;

      const query = await Query.findOneAndUpdate(
        filter,
        {
          $push: {
            replies: {
              senderId: req.userId,
              senderRole: isOwner ? 'academy_owner' : 'student',
              message: body.message,
              attachmentUrl: body.attachmentUrl,
              attachmentType: body.attachmentUrl?.endsWith('.pdf') ? 'pdf' : undefined,
              createdAt: new Date(),
            },
          },
          $set: {
            status: isOwner ? QueryStatus.IN_PROGRESS : QueryStatus.OPEN,
          },
        },
        { new: true }
      ).populate('studentId', 'name email');

      if (!query) {
        res.status(404).json(errorResponse('Query not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(query, 'Reply sent'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/queries/:id/resolve
 * Teacher marks query as resolved
 */
router.patch(
  '/:id/resolve',
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = await Query.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId },
        {
          $set: {
            status: QueryStatus.RESOLVED,
            resolvedAt: new Date(),
            resolvedBy: req.userId,
          },
        },
        { new: true }
      );

      if (!query) {
        res.status(404).json(errorResponse('Query not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(query, 'Query marked as resolved'));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
