import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runEvalSuite } from '../src/core/evalHarness.ts';

describe('Automated Agentic Regression & Adversarial Eval Harness', () => {
  it('passes all 5 RBAC, approval-gate, SLA & prompt-injection eval scenarios', async () => {
    const report = await runEvalSuite();
    assert.equal(report.passed, report.total);
    assert.equal(report.total, 5);
  });
});
