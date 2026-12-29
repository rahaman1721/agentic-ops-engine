import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { executeOpsWorkflow } from '../src/core/plannerEngine.ts';
import { analyzeRunTrace } from '../src/core/replayEngine.ts';
import { IdempotencyLedger } from '../src/core/idempotencyLedger.ts';

describe('Durable Pause/Resume Workflow & Trace Replay', () => {
  it('pauses on high-value refund and resumes with idempotent credit memo hit', async () => {
    const ledger = new IdempotencyLedger();

    const paused = await executeOpsWorkflow({
      runId: 'run-approve-1',
      goal: 'Process refund of INR 12400 for ORD-9041',
      actorId: 'op1',
      actorRole: 'operator',
      ledger,
    });
    assert.equal(paused.status, 'awaiting_human_approval');
    assert.equal(paused.pendingApprovalStepId, 'step-3-refund');

    const resumed = await executeOpsWorkflow({
      runId: 'run-approve-1',
      goal: 'Process refund of INR 12400 for ORD-9041',
      actorId: 'op1',
      actorRole: 'operator',
      approvedStepIds: ['step-3-refund'],
      ledger,
    });
    assert.equal(resumed.status, 'completed');

    const metrics = analyzeRunTrace(resumed);
    assert.equal(metrics.totalSteps, 3);
    assert.equal(metrics.cachedIdempotentCount, 1); // step-2-memo reused without double-creating memo
    assert.match(metrics.integrityHash, /^fnv1a-[0-9a-f]{8}$/);
  });
});
