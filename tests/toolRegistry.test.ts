import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultOpsRegistry } from '../src/core/plannerEngine.ts';
import { IdempotencyLedger } from '../src/core/idempotencyLedger.ts';

describe('Schema-Validated Tool Registry Tests', () => {
  it('rejects unknown tool calls and invalid Zod inputs cleanly without throwing', async () => {
    const registry = createDefaultOpsRegistry();
    const ledger = new IdempotencyLedger();
    const ctx = {
      runId: 'r-reg',
      actorId: 'op1',
      actorRole: 'operator' as const,
      tenantId: 't1',
      dryRun: false,
      approvedStepIds: new Set<string>(),
    };

    const unknown = await registry.invoke({
      stepId: 's1',
      toolName: 'shell.exec',
      rawInput: {},
      idempotencyKey: 'k1',
      ctx,
      ledger,
    });
    assert.equal(unknown.status, 'failed');

    const badOrder = await registry.invoke({
      stepId: 's2',
      toolName: 'retail.lookupOrder',
      rawInput: { orderId: 'BAD' },
      idempotencyKey: 'k2',
      ctx,
      ledger,
    });
    assert.equal(badOrder.status, 'failed');
  });
});
