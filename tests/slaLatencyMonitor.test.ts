import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateStepLatencySla } from '../src/core/slaLatencyMonitor.ts';
import type { WorkflowRun } from '../src/core/types.ts';

describe('Workflow Step P50/P95 Latency SLA Monitor', () => {
  it('computes P50/P95 step durations and flags budget breaches cleanly', () => {
    const mockRun: WorkflowRun = {
      runId: 'r-lat-1',
      goal: 'Check SLA',
      actorId: 'op',
      actorRole: 'operator',
      status: 'completed',
      startedAt: '2026-12-30T00:00:00.000Z',
      steps: [10, 20, 40, 320].map((durationMs, i) => ({
        stepId: `s-${i}`,
        toolName: 't',
        idempotencyKey: `k-${i}`,
        inputRedacted: {},
        status: 'executed',
        policyDecision: { allowed: true, requiresApproval: false, reason: 'ok' },
        durationMs,
        timestamp: '2026-12-30T00:00:00.000Z',
      })),
    };

    const strictCheck = evaluateStepLatencySla([mockRun], 250);
    assert.equal(strictCheck.sampleCount, 4);
    assert.equal(strictCheck.p50Ms, 20);
    assert.equal(strictCheck.p95Ms, 320);
    assert.equal(strictCheck.withinSlaBudget, false);

    assert.equal(evaluateStepLatencySla([mockRun], 500).withinSlaBudget, true);
  });
});
