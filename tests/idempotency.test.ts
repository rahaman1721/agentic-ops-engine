import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { IdempotencyLedger } from '../src/core/idempotencyLedger.ts';
import { ToolRegistry } from '../src/core/toolRegistry.ts';

describe('Exactly-Once Idempotency & Registry Validation', () => {
  it('executes side-effecting tool only once per idempotencyKey across retries', async () => {
    let executions = 0;
    const ledger = new IdempotencyLedger();
    const registry = new ToolRegistry().register<{ amount: number }, { charged: number; count: number }>({
      name: 'test.chargeOnce',
      domain: 'finance',
      description: 'Charge ledger once',
      riskTier: 'medium',
      requiredRoles: ['operator'],
      sideEffecting: true,
      inputSchema: z.object({ amount: z.number().positive() }),
      async execute(input) {
        executions += 1;
        return { charged: input.amount, count: executions };
      },
    });

    const ctx = {
      runId: 'r-idem',
      actorId: 'op1',
      actorRole: 'operator' as const,
      tenantId: 't1',
      dryRun: false,
      approvedStepIds: new Set<string>(),
    };

    const first = await registry.invoke({
      stepId: 's1',
      toolName: 'test.chargeOnce',
      rawInput: { amount: 500 },
      idempotencyKey: 'r-idem:s1',
      ctx,
      ledger,
    });
    const second = await registry.invoke({
      stepId: 's1',
      toolName: 'test.chargeOnce',
      rawInput: { amount: 500 },
      idempotencyKey: 'r-idem:s1',
      ctx,
      ledger,
    });

    assert.equal(first.status, 'executed');
    assert.equal(second.status, 'cached_idempotent');
    assert.equal(executions, 1);
  });
});
