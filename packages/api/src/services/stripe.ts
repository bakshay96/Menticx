import Stripe from 'stripe';
import { validateEnv } from '../config/env';

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;

  const env = validateEnv();
  _stripe = new Stripe(env.STRIPE_SECRET_KEY || 'sk_test_placeholder_key_must_be_set_in_env_file', {
    apiVersion: '2024-04-10',
    typescript: true,
  });

  return _stripe;
}

/**
 * Create a PaymentIntent for a course purchase.
 * Routes payment to teacher's Stripe Connect account with platform fee.
 */
export async function createCoursePaymentIntent({
  amount,
  currency,
  tenantStripeAccountId,
  platformFeePercent,
  metadata,
}: {
  amount: number;             // in smallest unit (paise/cents)
  currency: string;
  tenantStripeAccountId: string;
  platformFeePercent: number;
  metadata: Record<string, string>;
}): Promise<Stripe.PaymentIntent> {
  const stripe = getStripe();

  // Calculate platform fee (rounded to avoid floating point issues)
  const platformFee = Math.round(amount * (platformFeePercent / 100));

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency,
    application_fee_amount: platformFee,
    transfer_data: {
      destination: tenantStripeAccountId,
    },
    metadata,
    automatic_payment_methods: { enabled: true },
  });

  return paymentIntent;
}

/**
 * Create a Stripe Connect Express account link for teacher onboarding.
 */
export async function createConnectAccountLink({
  accountId,
  refreshUrl,
  returnUrl,
}: {
  accountId: string;
  refreshUrl: string;
  returnUrl: string;
}): Promise<string> {
  const stripe = getStripe();

  const link = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: refreshUrl,
    return_url: returnUrl,
    type: 'account_onboarding',
  });

  return link.url;
}

/**
 * Create a new Stripe Connect Express account for a teacher.
 */
export async function createConnectAccount(email: string): Promise<string> {
  const stripe = getStripe();

  const account = await stripe.accounts.create({
    type: 'express',
    email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
    business_type: 'individual',
  });

  return account.id;
}

/**
 * Retrieve a Stripe account's details (to check onboarding completion).
 */
export async function getConnectAccount(accountId: string): Promise<Stripe.Account> {
  return getStripe().accounts.retrieve(accountId);
}

/**
 * Construct a Stripe webhook event from raw body.
 */
export function constructWebhookEvent(
  rawBody: Buffer,
  signature: string,
  secret: string
): Stripe.Event {
  return getStripe().webhooks.constructEvent(rawBody, signature, secret);
}
