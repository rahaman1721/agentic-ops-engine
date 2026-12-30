import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DeadLetterQueue } from '../src/core/dlqQueue.ts';
import type { WorkflowRun } from '../src/core/types.ts';

function stubRun(runId: string, status: WorkflowRun['status']): WorkflowRun {
  return {
    runId,
    goal: 'Test workflow execution goal',
    actorId: 'op-1',
    actorRole: 'operator',
    status,
    steps: [
      {
        stepId: 'step-1',
        toolName: 'finance_issue_refund',
        idempotencyKey: 'k1',
        inputRedacted: {},
        status: status === 'completed' ? 'executed' : 'blocked',
        policyDecision: { allowed: status === 'completed', requiresApproval: false, reason: 'policy check' },
        durationMs: 12,
        timestamp: '2026-12-30T00:00:00.000Z',
      },
    ],
    startedAt: '2026-12-30T00:00:00.000Z',
    finishedAt: '2026-12-30T00:00:01.000Z',
  };
}

describe('Workflow Dead-Letter Queue (DLQ)', () => {
  it('captures failed/blocked runs and skips completed runs', () => {
    const dlq = new DeadLetterQueue(10);
    assert.equal(dlq.enqueueIfUnsuccessful(stubRun('r-ok', 'completed')), false);
    assert.equal(dlq.enqueueIfUnsuccessful(stubRun('r-blk', 'blocked_by_policy')), true);
    assert.equal(dlq.list().length, 1);
    assert.deepEqual(dlq.list()[0]?.failedTools, ['finance_issue_refund']);
    assert.equal(dlq.acknowledgeAndRemove('r-blk'), true);
    assert.equal(dlq.list().length, 0);
  });
});
