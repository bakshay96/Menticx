import { Router, Request, Response, NextFunction } from 'express';
import { Order, User, Course } from '@menticx/db';
import { OrderStatus, successResponse } from '@menticx/shared';
import { constructWebhookEvent } from '../services/stripe';
import { validateEnv } from '../config/env';

const router: Router = Router();

/**
 * POST /api/webhooks/stripe
 * Stripe sends events here. Raw body required (set in server.ts before JSON parser).
 * This is the ONLY place where order status updates are made — never trust client.
 */
router.post(
  '/stripe',
  async (req: Request, res: Response, next: NextFunction) => {
    const env = validateEnv();
    const sig = req.headers['stripe-signature'] as string;

    let event;
    try {
      event = constructWebhookEvent(req.body as Buffer, sig, env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder');
    } catch (err) {
      console.error('[Webhook] Signature verification failed:', (err as Error).message);
      res.status(400).json({ error: 'Webhook signature verification failed' });
      return;
    }

    try {
      switch (event.type) {
        case 'payment_intent.succeeded': {
          const pi = event.data.object as import('stripe').Stripe.PaymentIntent;
          const { tenantId, studentId, courseId } = pi.metadata;

          // Update order status
          await Order.findOneAndUpdate(
            { stripePaymentIntentId: pi.id },
            {
              $set: {
                status: OrderStatus.COMPLETED,
                stripeChargeId: pi.latest_charge as string,
              },
            }
          );

          // Grant course access to student
          await User.findByIdAndUpdate(studentId, {
            $addToSet: { enrolledCourseIds: courseId },
          });

          // Increment enrollment counter
          await Course.findByIdAndUpdate(courseId, {
            $inc: { enrollmentCount: 1 },
          });

          console.log(`[Webhook] Payment succeeded: student ${studentId} enrolled in course ${courseId}`);
          break;
        }

        case 'payment_intent.payment_failed': {
          const pi = event.data.object as import('stripe').Stripe.PaymentIntent;

          await Order.findOneAndUpdate(
            { stripePaymentIntentId: pi.id },
            {
              $set: {
                status: OrderStatus.FAILED,
                failureReason: pi.last_payment_error?.message ?? 'Unknown error',
              },
            }
          );

          console.log(`[Webhook] Payment failed: ${pi.id}`);
          break;
        }

        case 'account.updated': {
          // Stripe Connect account onboarding update
          const account = event.data.object as import('stripe').Stripe.Account;
          if (account.details_submitted) {
            const { Tenant } = await import('@menticx/db');
            await Tenant.findOneAndUpdate(
              { stripeAccountId: account.id },
              { $set: { stripeOnboardingComplete: true } }
            );
            console.log(`[Webhook] Stripe account onboarding complete: ${account.id}`);
          }
          break;
        }

        default:
          console.log(`[Webhook] Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
