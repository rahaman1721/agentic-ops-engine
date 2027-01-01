import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { verifyPlanGrounding } from '../src/core/hallucinationGuard.ts';

describe('verifyPlanGrounding', () => {
  it('passes when planned amount and order ID appear verbatim in goal', () => {
    const res = verifyPlanGrounding({
      goal: 'Issue refund of INR 12400 for ORD-9041',
      plannedArgs: { orderId: 'ORD-9041', amountInr: 12400 },
    });
    assert.equal(res.grounded, true);
    assert.deepEqual(res.ungroundedTokens, []);
  });

  it('flags hallucinated order IDs or mutated numeric amounts', () => {
    const res = verifyPlanGrounding({
      goal: 'Issue refund of INR 1240 for ORD-9041',
      plannedArgs: { orderId: 'ORD-9999', amountInr: 99000 },
    });
    assert.equal(res.grounded, false);
    assert.ok(res.ungroundedTokens.includes('ORD-9999'));
    assert.ok(res.ungroundedTokens.includes('99000'));
  });
});
