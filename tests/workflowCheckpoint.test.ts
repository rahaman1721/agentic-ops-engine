import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { serializeWorkflowCheckpoint, restoreWorkflowCheckpoint } from '../src/core/workflowCheckpoint.ts';
import type { WorkflowRun } from '../src/core/types.ts';

const SAMPLE_RUN: WorkflowRun = {
  runId: 'run-ckpt-1',
  goal: 'Process refund of INR 12400 for ORD-9041',
  actorId: 'ops-1',
  actorRole: 'operator',
  status: 'awaiting_human_approval',
  startedAt: '2027-01-01T09:00:00.000Z',
  pendingApprovalStepId: 'step-2',
  steps: [],
};

describe('workflowCheckpoint', () => {
  it('round-trips paused workflow runs cleanly with valid FNV-1a checksum', () => {
    const serialized = serializeWorkflowCheckpoint(SAMPLE_RUN, '2027-01-01T09:05:00.000Z');
    const restored = restoreWorkflowCheckpoint(serialized);
    assert.equal(restored.runId, 'run-ckpt-1');
    assert.equal(restored.pendingApprovalStepId, 'step-2');
    assert.equal(restored.status, 'awaiting_human_approval');
  });

  it('rejects tampered checkpoint payloads', () => {
    const serialized = serializeWorkflowCheckpoint(SAMPLE_RUN);
    const tampered = serialized.replace('awaiting_human_approval', 'completed');
    assert.throws(() => restoreWorkflowCheckpoint(tampered), /Checkpoint integrity mismatch/);
  });
});
