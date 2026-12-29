import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TenantBudgetGuard } from '../src/core/budgetGuard.ts';

describe('Multi-Tenant Budget & Step Guardrail', () => {
  it('allows spend within ceiling and blocks over-budget or excessive loop steps', () => {
    const guard = new TenantBudgetGuard();
    guard.configureTenant('madurai-retail', 10000, 5);

    const ok = guard.checkSpend('madurai-retail', 4000, 1);
    assert.equal(ok.allowed, true);
    assert.equal(ok.remainingInr, 6000);
    guard.recordSpend('madurai-retail', 4000);

    const overBudget = guard.checkSpend('madurai-retail', 7500, 2);
    assert.equal(overBudget.allowed, false);
    assert.match(overBudget.reason, /exceeds remaining tenant budget/);

    const loopGuard = guard.checkSpend('madurai-retail', 100, 6);
    assert.equal(loopGuard.allowed, false);
    assert.match(loopGuard.reason, /maxStepsPerRun/);
  });
});
