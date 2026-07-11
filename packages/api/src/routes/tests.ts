import { Router, Request, Response, NextFunction } from 'express';
import { Test, TestAttempt } from '@menticx/db';
import type { MCQQuestionDoc } from '@menticx/db';
import {
  CreateTestSchema,
  SubmitTestSchema,
  UserRole,
  successResponse,
  errorResponse,
} from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';
import { generateTestResultPDF, uploadBufferToS3 } from '../services/pdfGenerator';

const router: Router = Router();
router.use(tenantGuard);

/**
 * GET /api/tests?courseId=
 * List tests for a course (students see published only, teachers see all)
 */
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courseId, subjectId } = req.query as Record<string, string>;
    const isOwner = req.userRole === UserRole.ACADEMY_OWNER;

    const filter: Record<string, unknown> = { tenant_id: req.tenantId };
    if (courseId) filter.courseId = courseId;
    if (subjectId) filter.subjectId = subjectId;
    if (!isOwner) filter.isPublished = true;

    const tests = await Test.find(filter)
      .select(isOwner ? '' : '-questions.correctAnswer -questions.explanation')
      .sort({ createdAt: -1 });

    res.json(successResponse(tests));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/tests/:id
 * Get test (removes correct answers for students)
 */
router.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isOwner = req.userRole === UserRole.ACADEMY_OWNER;

    const test = await Test.findOne({
      _id: req.params.id,
      tenant_id: req.tenantId,
      ...(isOwner ? {} : { isPublished: true }),
    }).select(isOwner ? '' : '-questions.correctAnswer -questions.explanation');

    if (!test) {
      res.status(404).json(errorResponse('Test not found', 'NOT_FOUND'));
      return;
    }

    // For students: check attempt count
    if (!isOwner && test.maxAttempts > 0) {
      const attemptCount = await TestAttempt.countDocuments({
        tenant_id: req.tenantId,
        testId: test._id,
        studentId: req.userId,
      });

      if (attemptCount >= test.maxAttempts) {
        res.status(403).json(
          errorResponse(
            `Maximum attempts (${test.maxAttempts}) reached for this test`,
            'MAX_ATTEMPTS_REACHED'
          )
        );
        return;
      }
    }

    res.json(successResponse(test));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/tests
 * Create a test (Academy Owner only)
 */
router.post(
  '/',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateTestSchema.parse(req.body);

      const test = await Test.create({
        ...body,
        tenant_id: req.tenantId,
      });

      res.status(201).json(successResponse(test, 'Test created'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/tests/:id
 * Update test (Academy Owner only)
 */
router.put(
  '/:id',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = CreateTestSchema.partial().parse(req.body);

      const test = await Test.findOneAndUpdate(
        { _id: req.params.id, tenant_id: req.tenantId },
        { $set: body },
        { new: true, runValidators: true }
      );

      if (!test) {
        res.status(404).json(errorResponse('Test not found', 'NOT_FOUND'));
        return;
      }

      res.json(successResponse(test, 'Test updated'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/tests/:id/submit
 * Student submits a test — calculates score against predefined answers
 */
router.post(
  '/:id/submit',
  authenticate,
  authorize(UserRole.STUDENT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = SubmitTestSchema.parse(req.body);

      const test = await Test.findOne({
        _id: req.params.id,
        tenant_id: req.tenantId,
        isPublished: true,
      });

      if (!test) {
        res.status(404).json(errorResponse('Test not found', 'NOT_FOUND'));
        return;
      }

      // Check attempt limit
      const attemptCount = await TestAttempt.countDocuments({
        tenant_id: req.tenantId,
        testId: test._id,
        studentId: req.userId,
      });

      if (test.maxAttempts > 0 && attemptCount >= test.maxAttempts) {
        res.status(403).json(
          errorResponse('Maximum attempts reached', 'MAX_ATTEMPTS_REACHED')
        );
        return;
      }

      // ── Grade the test ────────────────────────────────────
      const questionMap = new Map<string, MCQQuestionDoc>(
        test.questions.map((q: MCQQuestionDoc) => [q._id.toString(), q])
      );

      let totalScore = 0;
      const gradedAnswers = body.answers.map((answer) => {
        const question = questionMap.get(answer.questionId);
        if (!question) {
          return {
            questionId: answer.questionId,
            selectedOption: answer.selectedOption,
            correctAnswer: null,
            isCorrect: false,
            marksAwarded: 0,
          };
        }

        const isCorrect =
          answer.selectedOption !== null &&
          answer.selectedOption === question.correctAnswer;

        const marksAwarded = isCorrect ? question.marks : 0;
        totalScore += marksAwarded;

        return {
          questionId: question._id,
          selectedOption: answer.selectedOption,
          correctAnswer: question.correctAnswer,
          isCorrect,
          marksAwarded,
        };
      });

      const percentage = Number(((totalScore / test.totalMarks) * 100).toFixed(2));
      const isPassed = percentage >= test.passMark;

      const attempt = await TestAttempt.create({
        tenant_id: req.tenantId,
        testId: test._id,
        courseId: test.courseId,
        studentId: req.userId,
        answers: gradedAnswers,
        score: totalScore,
        totalMarks: test.totalMarks,
        percentage,
        isPassed,
        timeTakenSeconds: body.timeTakenSeconds,
        attemptNumber: attemptCount + 1,
        submittedAt: new Date(),
      });

      res.status(201).json(
        successResponse(
          {
            attempt: {
              _id: attempt._id,
              score: totalScore,
              totalMarks: test.totalMarks,
              percentage,
              isPassed,
              attemptNumber: attempt.attemptNumber,
              answers: gradedAnswers,
            },
          },
          isPassed ? '🎉 Test passed!' : 'Test submitted. Keep practicing!'
        )
      );
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/tests/:id/attempts
 * List attempts — teacher sees all students', student sees their own
 */
router.get(
  '/:id/attempts',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const isOwner = req.userRole === UserRole.ACADEMY_OWNER;

      const filter: Record<string, unknown> = {
        tenant_id: req.tenantId,
        testId: req.params.id,
      };

      if (!isOwner) filter.studentId = req.userId;

      const attempts = await TestAttempt.find(filter)
        .populate('studentId', 'name email')
        .sort({ submittedAt: -1 });

      res.json(successResponse(attempts));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/tests/attempts/:attemptId/send-result
 * Teacher sends result PDF to student (generates PDF + stores in S3)
 */
router.post(
  '/attempts/:attemptId/send-result',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const attempt = await TestAttempt.findOne({
        _id: req.params.attemptId,
        tenant_id: req.tenantId,
      })
        .populate('studentId', 'name email')
        .populate('testId', 'title questions');

      if (!attempt) {
        res.status(404).json(errorResponse('Attempt not found', 'NOT_FOUND'));
        return;
      }

      // Generate PDF result
      const pdfBuffer = await generateTestResultPDF(attempt);

      // Upload PDF to S3
      const s3Key = `results/${req.tenantId}/${attempt._id}.pdf`;
      await uploadBufferToS3(s3Key, pdfBuffer, 'application/pdf');

      const pdfUrl = `https://${process.env.AWS_CLOUDFRONT_DOMAIN}/${s3Key}`;

      // Mark as sent
      await TestAttempt.findByIdAndUpdate(attempt._id, {
        resultSentToStudent: true,
        resultPdfUrl: pdfUrl,
      });

      res.json(successResponse({ pdfUrl }, 'Result PDF generated and sent'));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
