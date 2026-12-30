import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeBackoffDelayMs, isTransientError, withTransientRetry } from '../src/core/retryPolicy.ts';

describe('Bounded Exponential Retry Policy', () => {
  it('retries transient timeouts and fails fast on deterministic validation errors', async () => {
    let calls = 0;
    const ok = await withTransientRetry(async () => {
      calls += 1;
      if (calls < 3) throw new Error('503 service temporarily unavailable');
      return 'settled';
    }, 3);

    assert.equal(ok.result, 'settled');
    assert.equal(ok.attempts, 3);
    assert.equal(computeBackoffDelayMs(3, 100, 1000, 0), 400);
    assert.equal(isTransientError(new Error('Invalid schema')), false);

    await assert.rejects(
      () =>
        withTransientRetry(async () => {
          throw new Error('RBAC permission denied');
        }, 3),
      /RBAC permission denied/,
    );
  });
});
