import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkInventoryTool, lookupOrderTool } from '../src/tools/retailTools.ts';
import { escalateSlaTicketTool } from '../src/tools/supportTools.ts';
import type { ExecutionContext } from '../src/core/types.ts';

const ctx: ExecutionContext = {
  runId: 'r-dom',
  actorId: 'u1',
  actorRole: 'operator',
  tenantId: 't1',
  dryRun: false,
  approvedStepIds: new Set(),
};

describe('Domain Tools Contracts', () => {
  it('returns seeded order and reorder threshold status accurately', async () => {
    const order = (await lookupOrderTool.execute({ orderId: 'ORD-9041' }, ctx)) as { found: boolean; sku: string };
    assert.equal(order.found, true);
    assert.equal(order.sku, 'MDU-INV-220');

    const stock = (await checkInventoryTool.execute({ sku: 'MDU-INV-220' }, ctx)) as { belowReorderPoint: boolean };
    assert.equal(stock.belowReorderPoint, true);
  });

  it('routes p1 SLA tickets to Madurai-Rapid-Ops with 30m deadline', async () => {
    const sla = (await escalateSlaTicketTool.execute(
      { orderId: 'ORD-9041', severity: 'p1', summary: 'Enterprise shipment damaged during Madurai hub transit' },
      ctx,
    )) as { slaMinutes: number; assignedQueue: string };
    assert.equal(sla.slaMinutes, 30);
    assert.equal(sla.assignedQueue, 'Madurai-Rapid-Ops');
  });
});
