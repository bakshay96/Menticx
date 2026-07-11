import crypto from 'crypto';
import { validateEnv } from '../config/env';

export interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt?: string;
  status: string;
  attempts: number;
  created_at: number;
}

/**
 * Creates a Razorpay Order via direct HTTP Basic Auth.
 * Amount must be in smallest currency unit (paise for INR).
 */
export async function createRazorpayOrder({
  amount,
  currency,
  receipt,
  notes,
}: {
  amount: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const env = validateEnv();
  const keyId = env.RAZORPAY_KEY_ID || 'rzp_test_placeholder';
  const keySecret = env.RAZORPAY_KEY_SECRET || 'secret_placeholder';

  // Basic auth header
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      amount,
      currency,
      receipt,
      notes,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Razorpay API Error: ${response.status} - ${errorText}`);
  }

  return (await response.json()) as RazorpayOrder;
}

/**
 * Verifies a Razorpay payment signature.
 */
export function verifyRazorpaySignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const env = validateEnv();
  const keySecret = env.RAZORPAY_KEY_SECRET || 'secret_placeholder';

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(body)
    .digest('hex');

  return expectedSignature === razorpaySignature;
}
