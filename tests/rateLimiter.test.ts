import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowRateLimiter } from '../src/core/rateLimiter.ts';

describe('Sliding-Window Actor Rate Limiter', () => {
  it('throttles actors exceeding quota and resets cleanly after window expires', () => {
    const limiter = new SlidingWindowRateLimiter(2, 1000);
    assert.equal(limiter.consume('op-1', 100).allowed, true);
    assert.equal(limiter.consume('op-1', 200).allowed, true);

    const throttled = limiter.consume('op-1', 300);
    assert.equal(throttled.allowed, false);
    assert.equal(throttled.remaining, 0);

    const recovered = limiter.consume('op-1', 1200);
    assert.equal(recovered.allowed, true);
  });
});
