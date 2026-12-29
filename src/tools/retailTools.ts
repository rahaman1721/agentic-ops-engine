import { z } from 'zod';
import type { ToolDefinition } from '../core/types.ts';

const MOCK_ORDERS = new Map([
  ['ORD-9041', { orderId: 'ORD-9041', sku: 'MDU-INV-220', customerTier: 'enterprise', amountInr: 12400, status: 'delivered_damaged' }],
  ['ORD-9042', { orderId: 'ORD-9042', sku: 'CHN-POS-108', customerTier: 'standard', amountInr: 1850, status: 'delayed_transit' }],
]);

const MOCK_STOCK = new Map([
  ['MDU-INV-220', { sku: 'MDU-INV-220', warehouse: 'Madurai-Hub-01', availableQty: 3, reorderPoint: 10 }],
  ['CHN-POS-108', { sku: 'CHN-POS-108', warehouse: 'Chennai-Hub-02', availableQty: 42, reorderPoint: 15 }],
]);

export const lookupOrderTool: ToolDefinition<{ orderId: string }> = {
  name: 'retail.lookupOrder',
  domain: 'retail',
  description: 'Fetch order state, SKU, amount, and delivery exception status (read-only).',
  riskTier: 'low',
  requiredRoles: ['read_only', 'operator', 'finance_approver', 'admin'],
  sideEffecting: false,
  inputSchema: z.object({ orderId: z.string().regex(/^ORD-\d{4,}$/) }),
  async execute(input) {
    const order = MOCK_ORDERS.get(input.orderId);
    if (!order) {
      return { found: false, orderId: input.orderId };
    }
    return { found: true, ...order };
  },
};

export const checkInventoryTool: ToolDefinition<{ sku: string }> = {
  name: 'retail.checkInventory',
  domain: 'retail',
  description: 'Inspect current warehouse inventory quantity and reorder threshold (read-only).',
  riskTier: 'low',
  requiredRoles: ['read_only', 'operator', 'finance_approver', 'admin'],
  sideEffecting: false,
  inputSchema: z.object({ sku: z.string().min(4) }),
  async execute(input) {
    const stock = MOCK_STOCK.get(input.sku) ?? {
      sku: input.sku,
      warehouse: 'Madurai-Hub-01',
      availableQty: 0,
      reorderPoint: 10,
    };
    return {
      ...stock,
      belowReorderPoint: stock.availableQty <= stock.reorderPoint,
    };
  },
};

export const triggerRestockTool: ToolDefinition<{ sku: string; quantity: number; warehouse: string }> = {
  name: 'retail.triggerRestock',
  domain: 'retail',
  description: 'Create an idempotent warehouse replenishment purchase requisition.',
  riskTier: 'medium',
  requiredRoles: ['operator', 'admin'],
  sideEffecting: true,
  inputSchema: z.object({
    sku: z.string().min(4),
    quantity: z.number().int().min(1).max(500),
    warehouse: z.string().min(3),
  }),
  async execute(input) {
    return {
      requisitionId: `REQ-${input.sku}-${input.quantity}`,
      status: 'queued_for_dispatch',
      warehouse: input.warehouse,
    };
  },
};
