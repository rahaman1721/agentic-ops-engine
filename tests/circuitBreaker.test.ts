import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ToolCircuitBreaker } from '../src/core/circuitBreaker.ts';

describe('Per-Tool Consecutive Failure Circuit Breaker', () => {
  it('opens circuit after threshold failures and transitions through HALF_OPEN cleanly', () => {
    const cb = new ToolCircuitBreaker(2, 5_000);
    assert.equal(cb.canExecute('refund_tool', 1_000).allowed, true);

    assert.equal(cb.recordFailure('refund_tool', 1_000), 'CLOSED');
    assert.equal(cb.recordFailure('refund_tool', 1_500), 'OPEN');
    assert.equal(cb.canExecute('refund_tool', 3_000).allowed, false);

    const probe = cb.canExecute('refund_tool', 6_600);
    assert.equal(probe.allowed, true);
    assert.equal(probe.state, 'HALF_OPEN');

    cb.recordSuccess('refund_tool');
    assert.equal(cb.canExecute('refund_tool', 7_000).state, 'CLOSED');
  });
});
