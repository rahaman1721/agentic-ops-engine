import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signWebhookPayload, verifyWebhookSignature } from '../src/core/webhookSigner.ts';

describe('HMAC-SHA256 Webhook Signature Verification', () => {
  const secret = 'test-webhook-signing-key-32-chars!!';

  it('verifies valid fresh HMAC-SHA256 webhook signatures cleanly', () => {
    const payload = JSON.stringify({ event: 'refund.approved', runId: 'run-101' });
    const ts = 1798500000;
    const sig = signWebhookPayload(payload, secret, ts);

    const res = verifyWebhookSignature({
      payload,
      signatureHex: sig,
      secret,
      timestampSec: ts,
      nowSec: ts + 30,
    });
    assert.equal(res.valid, true);
  });

  it('rejects tampered payloads and expired replay timestamps', () => {
    const payload = JSON.stringify({ event: 'refund.approved', runId: 'run-101' });
    const ts = 1798500000;
    const sig = signWebhookPayload(payload, secret, ts);

    const tampered = verifyWebhookSignature({
      payload: JSON.stringify({ event: 'refund.approved', runId: 'run-999' }),
      signatureHex: sig,
      secret,
      timestampSec: ts,
      nowSec: ts + 10,
    });
    assert.equal(tampered.valid, false);

    const expired = verifyWebhookSignature({
      payload,
      signatureHex: sig,
      secret,
      timestampSec: ts,
      nowSec: ts + 601,
    });
    assert.equal(expired.valid, false);
  });
});
