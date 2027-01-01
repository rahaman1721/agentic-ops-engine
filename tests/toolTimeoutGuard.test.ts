import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { executeWithTimeout, ToolTimeoutError } from '../src/core/toolTimeoutGuard.ts';

describe('executeWithTimeout', () => {
  it('resolves cleanly when operation finishes before deadline', async () => {
    const res = await executeWithTimeout('lookup_order', 200, async () => ({ orderId: 'ORD-9041' }));
    assert.deepEqual(res.value, { orderId: 'ORD-9041' });
    assert.equal(res.timedOut, false);
    assert.ok(res.durationMs >= 0);
  });

  it('rejects with ToolTimeoutError when operation stalls past deadline', async () => {
    await assert.rejects(
      () =>
        executeWithTimeout('slow_erp_sync', 25, async () => {
          await new Promise((r) => setTimeout(r, 150));
          return 'late';
        }),
      (err: unknown) => err instanceof ToolTimeoutError && err.toolName === 'slow_erp_sync' && err.timeoutMs === 25,
    );
  });
});
