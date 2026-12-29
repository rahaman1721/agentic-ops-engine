import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateToolPolicy } from '../src/core/permissions.ts';
import { issueRefundTool } from '../src/tools/financeTools.ts';
import { lookupOrderTool } from '../src/tools/retailTools.ts';
import type { ExecutionContext } from '../src/core/types.ts';

const baseCtx = (role: ExecutionContext['actorRole'], approved: string[] = []): ExecutionContext => ({
  runId: 'run-perm',
  actorId: 'tester',
  actorRole: role,
  tenantId: 't1',
  dryRun: false,
  approvedStepIds: new Set(approved),
});

describe('RBAC & Human-Approval Policy Tests', () => {
  it('blocks read_only actors from invoking finance refund tools', () => {
    const decision = evaluateToolPolicy(
      issueRefundTool,
      { orderId: 'ORD-9041', amountInr: 1200, currency: 'INR' },
      baseCtx('read_only'),
      's1',
    );
    assert.equal(decision.allowed, false);
    assert.equal(decision.requiresApproval, false);
  });

  it('requires explicit step approval for refunds > INR 5000', () => {
    const blocked = evaluateToolPolicy(
      issueRefundTool,
      { orderId: 'ORD-9041', amountInr: 12400, currency: 'INR' },
      baseCtx('operator'),
      'step-3',
    );
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.requiresApproval, true);

    const approved = evaluateToolPolicy(
      issueRefundTool,
      { orderId: 'ORD-9041', amountInr: 12400, currency: 'INR' },
      baseCtx('operator', ['step-3']),
      'step-3',
    );
    assert.equal(approved.allowed, true);
  });

  it('allows read_only actors to run low-risk read-only order lookup', () => {
    const ok = evaluateToolPolicy(lookupOrderTool, { orderId: 'ORD-9041' }, baseCtx('read_only'), 's0');
    assert.equal(ok.allowed, true);
  });
});
