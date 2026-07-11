import { Router, Request, Response, NextFunction } from 'express';
import { Order, User, Course } from '@menticx/db';
import { OrderStatus, UserRole, successResponse, errorResponse } from '@menticx/shared';
import { tenantGuard } from '../middleware/tenantGuard';
import { authenticate, authorize } from '../middleware/auth';
import { createRazorpayOrder, verifyRazorpaySignature } from '../services/razorpay';
import { validateEnv } from '../config/env';

const router: Router = Router();
router.use(tenantGuard);

/**
 * POST /api/orders/checkout
 * Create a Razorpay Order for course/batch purchase
 */
router.post(
  '/checkout',
  authenticate,
  authorize(UserRole.STUDENT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const env = validateEnv();
      const { courseId, batchId } = req.body as { courseId?: string; batchId?: string };

      if (!courseId && !batchId) {
        res.status(400).json(errorResponse('Either courseId or batchId must be provided', 'VALIDATION_ERROR'));
        return;
      }

      let price = 0;
      let currency = 'inr';
      let title = '';
      let notes: Record<string, string> = {
        tenantId: req.tenantId!,
        studentId: req.userId!,
      };

      if (batchId) {
        const { Batch } = await import('@menticx/db');
        const batch = await Batch.findOne({
          _id: batchId,
          tenant_id: req.tenantId,
          isPublished: true,
        });

        if (!batch) {
          res.status(404).json(errorResponse('Batch not found', 'NOT_FOUND'));
          return;
        }

        // Check if already purchased
        const existingOrder = await Order.findOne({
          tenant_id: req.tenantId,
          studentId: req.userId,
          batchId,
          status: OrderStatus.COMPLETED,
        });

        if (existingOrder) {
          res.status(409).json(errorResponse('You already own this batch', 'ALREADY_PURCHASED'));
          return;
        }

        // Calculate dynamic discount price
        const now = new Date();
        const startValid = !batch.discountStartDate || now >= new Date(batch.discountStartDate);
        const endValid = !batch.discountEndDate || now <= new Date(batch.discountEndDate);
        
        const activePrice = (batch.discountPrice && batch.discountPrice > 0 && startValid && endValid)
          ? batch.discountPrice
          : batch.price;

        price = activePrice;
        currency = batch.currency || 'inr';
        title = batch.title;
        notes.batchId = batch._id.toString();

        // Free batches — enroll directly
        if (price === 0) {
          const courseIds = batch.courses.map((c: any) => c.courseId);
          await User.findByIdAndUpdate(req.userId, {
            $addToSet: { enrolledCourseIds: { $each: courseIds } },
          });
          await Batch.findByIdAndUpdate(batchId, { $inc: { enrollmentCount: 1 } });
          res.json(successResponse({ enrolled: true }, 'Enrolled in free batch successfully'));
          return;
        }
      } else {
        const course = await Course.findOne({
          _id: courseId,
          tenant_id: req.tenantId,
          isPublished: true,
        });

        if (!course) {
          res.status(404).json(errorResponse('Course not found', 'NOT_FOUND'));
          return;
        }

        // Check if already purchased
        const existingOrder = await Order.findOne({
          tenant_id: req.tenantId,
          studentId: req.userId,
          courseId,
          status: OrderStatus.COMPLETED,
        });

        if (existingOrder) {
          res.status(409).json(errorResponse('You already own this course', 'ALREADY_PURCHASED'));
          return;
        }

        // Free courses — enroll directly
        if (course.price === 0) {
          await User.findByIdAndUpdate(req.userId, {
            $addToSet: { enrolledCourseIds: courseId },
          });
          await Course.findByIdAndUpdate(courseId, { $inc: { enrollmentCount: 1 } });
          res.json(successResponse({ enrolled: true }, 'Enrolled in free course'));
          return;
        }

        price = course.price;
        currency = course.currency || 'inr';
        title = course.title;
        notes.courseId = course._id.toString();
      }

      // Calculate platform fee
      const platformFee = Math.round(price * (env.STRIPE_PLATFORM_FEE_PERCENT / 100));

      // Generate a unique receipt id
      const receiptId = `rcpt_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      // Create Razorpay Order
      const rzpOrder = await createRazorpayOrder({
        amount: price,
        currency: currency.toUpperCase(),
        receipt: receiptId,
        notes,
      });

      // Create pending order locally
      await Order.create({
        tenant_id: req.tenantId,
        studentId: req.userId,
        ...(courseId && { courseId }),
        ...(batchId && { batchId }),
        amount: price,
        currency,
        platformFee,
        teacherEarnings: price - platformFee,
        stripePaymentIntentId: rzpOrder.id, // Store Razorpay order ID here
        status: OrderStatus.PENDING,
      });

      res.json(
        successResponse({
          razorpayOrderId: rzpOrder.id,
          amount: price,
          currency: currency.toUpperCase(),
          razorpayKeyId: env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
          studentName: req.headers['x-user-name'] || 'Student',
          studentEmail: req.headers['x-user-email'] || '',
        })
      );
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/orders/verify
 * Verify Razorpay Signature and complete purchase
 */
router.post(
  '/verify',
  authenticate,
  authorize(UserRole.STUDENT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body as {
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
      };

      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        res.status(400).json(errorResponse('Missing verification signatures', 'INVALID_SIGNATURE'));
        return;
      }

      // Verify the cryptographic signature
      const isValid = verifyRazorpaySignature({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });

      if (!isValid) {
        res.status(400).json(errorResponse('Signature verification failed', 'INVALID_SIGNATURE'));
        return;
      }

      // Find the corresponding order
      const order = await Order.findOne({
        tenant_id: req.tenantId,
        stripePaymentIntentId: razorpayOrderId,
        status: OrderStatus.PENDING,
      });

      if (!order) {
        res.status(404).json(errorResponse('Order not found or already verified', 'NOT_FOUND'));
        return;
      }

      // Complete order in database
      order.status = OrderStatus.COMPLETED;
      order.stripeChargeId = razorpayPaymentId; // Store payment ID here
      await order.save();

      if (order.batchId) {
        const { Batch } = await import('@menticx/db');
        const batch = await Batch.findById(order.batchId);
        if (batch) {
          const courseIds = batch.courses.map((c: any) => c.courseId);
          // Grant all courses inside the batch to the student
          await User.findByIdAndUpdate(order.studentId, {
            $addToSet: { enrolledCourseIds: { $each: courseIds } },
          });

          // Increment enrollment counters for the batch and its courses
          await Batch.findByIdAndUpdate(order.batchId, { $inc: { enrollmentCount: 1 } });
          await Course.updateMany(
            { _id: { $in: courseIds } },
            { $inc: { enrollmentCount: 1 } }
          );
        }
      } else {
        // Grant course access to student
        await User.findByIdAndUpdate(order.studentId, {
          $addToSet: { enrolledCourseIds: order.courseId },
        });

        // Increment enrollment counter
        await Course.findByIdAndUpdate(order.courseId, {
          $inc: { enrollmentCount: 1 },
        });
      }

      res.json(successResponse({ success: true }, 'Payment verified & access unlocked!'));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/orders/my
 * Student's purchase history
 */
router.get(
  '/my',
  authenticate,
  authorize(UserRole.STUDENT),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const orders = await Order.find({
        tenant_id: req.tenantId,
        studentId: req.userId,
        status: OrderStatus.COMPLETED,
      })
        .populate('courseId', 'title thumbnailUrl')
        .populate('batchId', 'title')
        .sort({ createdAt: -1 });

      res.json(successResponse(orders));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/orders/students
 * Teacher views all students who have enrolled in any course in their academy
 */
router.get(
  '/students',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
      const skip = (page - 1) * limit;

      // Get all completed orders for this tenant, grouped by student
      const studentOrders = await Order.aggregate([
        { $match: { tenant_id: req.tenantId, status: OrderStatus.COMPLETED } },
        {
          $group: {
            _id: '$studentId',
            totalSpent: { $sum: '$amount' },
            coursesEnrolled: { $addToSet: '$courseId' },
            lastPurchaseAt: { $max: '$createdAt' },
          },
        },
        { $sort: { lastPurchaseAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ]);

      // Populate student details
      const { User } = await import('@menticx/db');
      const studentIds = studentOrders.map((s) => s._id);
      const users = await User.find({ _id: { $in: studentIds } }).select('name email avatarUrl enrolledCourseIds createdAt');

      const userMap = new Map(users.map((u) => [u._id.toString(), u]));

      const students = studentOrders.map((s) => {
        const u = userMap.get(s._id.toString());
        return {
          ...u?.toObject(),
          totalSpent: s.totalSpent,
          coursesEnrolled: u?.enrolledCourseIds?.length ?? 0,
          lastPurchaseAt: s.lastPurchaseAt,
        };
      });

      const totalUnique = await Order.distinct('studentId', {
        tenant_id: req.tenantId,
        status: OrderStatus.COMPLETED,
      });

      res.json(successResponse({ students, total: totalUnique.length, page, limit }));
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/orders (Academy Owner)
 * Teacher views all orders for their academy
 */
router.get(
  '/',
  authenticate,
  authorize(UserRole.ACADEMY_OWNER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const orders = await Order.find({ tenant_id: req.tenantId })
        .populate('studentId', 'name email')
        .populate('courseId', 'title')
        .populate('batchId', 'title')
        .sort({ createdAt: -1 });

      const stats = {
        totalRevenue: orders
          .filter((o) => o.status === OrderStatus.COMPLETED)
          .reduce((sum, o) => sum + o.teacherEarnings, 0),
        totalOrders: orders.length,
        completedOrders: orders.filter((o) => o.status === OrderStatus.COMPLETED).length,
      };

      res.json(successResponse({ orders, stats }));
    } catch (err) {
      next(err);
    }
  }
);

export default router;

