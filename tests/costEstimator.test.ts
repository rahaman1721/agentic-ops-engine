import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estimateWorkflowEnvelopeCost } from '../src/core/costEstimator.ts';

describe('Workflow Token & Tool Envelope Cost Estimator', () => {
  it('computes multi-step execution cost and flags ceiling breaches', () => {
    const ok = estimateWorkflowEnvelopeCost(['low', 'medium', 'critical'], 10);
    assert.equal(ok.stepCount, 3);
    assert.equal(ok.estimatedTokenAndToolCostInr, 3.1);
    assert.equal(ok.withinCap, true);

    const over = estimateWorkflowEnvelopeCost(['critical', 'critical'], 4);
    assert.equal(over.withinCap, false);
  });
});
