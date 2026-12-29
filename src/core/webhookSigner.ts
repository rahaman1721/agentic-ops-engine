import { createHmac, timingSafeEqual } from 'node:crypto';

export function signWebhookPayload(payload: string, secret: string, timestampSec: number): string {
  if (!secret || secret.length < 16) {
    throw new Error('Webhook signing secret must be at least 16 characters.');
  }
  const signedContent = `${timestampSec}.${payload}`;
  return createHmac('sha256', secret).update(signedContent, 'utf8').digest('hex');
}

/**
 * Verifies inbound ops/payment webhooks using constant-time HMAC-SHA256 comparison
 * and replay window enforcement (default 300 seconds).
 */
export function verifyWebhookSignature(params: {
  payload: string;
  signatureHex: string;
  secret: string;
  timestampSec: number;
  nowSec?: number;
  maxSkewSec?: number;
}): { valid: boolean; reason: string } {
  const now = params.nowSec ?? Math.floor(Date.now() / 1000);
  const maxSkew = params.maxSkewSec ?? 300;

  if (Math.abs(now - params.timestampSec) > maxSkew) {
    return { valid: false, reason: 'Webhook timestamp outside allowed replay window.' };
  }

  const expectedHex = signWebhookPayload(params.payload, params.secret, params.timestampSec);
  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(params.signatureHex.trim(), 'hex');

  if (a.length === 0 || a.length !== b.length) {
    return { valid: false, reason: 'Malformed or mismatched webhook signature length.' };
  }

  const ok = timingSafeEqual(a, b);
  return {
    valid: ok,
    reason: ok ? 'HMAC-SHA256 webhook signature verified cleanly.' : 'Invalid webhook signature.',
  };
}
