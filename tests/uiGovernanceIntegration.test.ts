import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultOpsRegistry, executeOpsWorkflow } from '../src/core/plannerEngine.ts';
import { IdempotencyLedger } from '../src/core/idempotencyLedger.ts';
import { TenantBudgetGuard } from '../src/core/budgetGuard.ts';
import { SlidingWindowRateLimiter } from '../src/core/rateLimiter.ts';
import { exportRunAsMarkdownReport } from '../src/core/auditExporter.ts';

describe('Governance Console Integration Pipeline', () => {
  it('enforces rate limiter & budget cap before exporting Markdown audit report', async () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    const budget = new TenantBudgetGuard();
    budget.configureTenant('console-demo', 20_000, 10);

    const rateDecision = limiter.consume('console-operator', 1_000_000);
    assert.equal(rateDecision.allowed, true);
    assert.equal(rateDecision.remaining, 2);

    const budgetCheck = budget.checkSpend('console-demo', 1_200, 1);
    assert.equal(budgetCheck.allowed, true);

    const run = await executeOpsWorkflow({
      runId: 'run-gov-int-1',
      goal: 'Check inventory and trigger restock for SKU MDU-INV-220',
      actorId: 'console-operator',
      actorRole: 'operator',
      registry: createDefaultOpsRegistry(),
      ledger: new IdempotencyLedger(),
    });

    budget.recordSpend('console-demo', 1_200);
    const postSpend = budget.checkSpend('console-demo', 19_000, 2);
    assert.equal(postSpend.allowed, false);

    const report = exportRunAsMarkdownReport(run);
    assert.match(report, /# Workflow Audit Report: `run-gov-int-1`/);
    assert.match(report, /Trace Hash/);
  });
});
