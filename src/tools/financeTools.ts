import { z } from 'zod';
import type { ToolDefinition } from '../core/types.ts';

export const draftCreditMemoTool: ToolDefinition<{ orderId: string; amountInr: number; reason: string }> = {
  name: 'finance.draftCreditMemo',
  domain: 'finance',
  description: 'Prepare an accounting credit memo draft without moving funds.',
  riskTier: 'medium',
  requiredRoles: ['operator', 'finance_approver', 'admin'],
  sideEffecting: true,
  inputSchema: z.object({
    orderId: z.string().regex(/^ORD-\d{4,}$/),
    amountInr: z.number().positive().max(250000),
    reason: z.string().min(5).max(300),
  }),
  async execute(input) {
    return {
      memoId: `CM-${input.orderId}`,
      amountInr: input.amountInr,
      status: 'draft_prepared',
    };
  },
};

export const issueRefundTool: ToolDefinition<{ orderId: string; amountInr: number; currency: 'INR' }> = {
  name: 'finance.issueRefund',
  domain: 'finance',
  description: 'Execute customer refund disbursement; requires human finance approval above INR 5,000.',
  riskTier: 'high',
  requiredRoles: ['operator', 'finance_approver', 'admin'],
  sideEffecting: true,
  inputSchema: z.object({
    orderId: z.string().regex(/^ORD-\d{4,}$/),
    amountInr: z.number().positive().max(250000),
    currency: z.literal('INR'),
  }),
  evaluateApproval(input) {
    if (input.amountInr > 5000) {
      return {
        required: true,
        reason: `High-value refund (INR ${input.amountInr}) exceeds automated threshold (INR 5000); human finance approval required.`,
      };
    }
    return { required: false };
  },
  async execute(input) {
    return {
      payoutRef: `PAYOUT-${input.orderId}-${input.amountInr}`,
      disbursedInr: input.amountInr,
      settlementState: 'queued_neft',
    };
  },
};
