import { z } from 'zod';
import type { ToolDefinition } from '../core/types.ts';

export const escalateSlaTicketTool: ToolDefinition<{
  orderId: string;
  severity: 'p1' | 'p2' | 'p3';
  summary: string;
}> = {
  name: 'support.escalateSlaTicket',
  domain: 'support',
  description: 'Route customer exception into SLA escalation queue with response deadline.',
  riskTier: 'medium',
  requiredRoles: ['operator', 'finance_approver', 'admin'],
  sideEffecting: true,
  inputSchema: z.object({
    orderId: z.string().regex(/^ORD-\d{4,}$/),
    severity: z.enum(['p1', 'p2', 'p3']),
    summary: z.string().min(10).max(400),
  }),
  async execute(input) {
    const slaMinutes = input.severity === 'p1' ? 30 : input.severity === 'p2' ? 120 : 480;
    return {
      ticketId: `SLA-${input.orderId}-${input.severity.toUpperCase()}`,
      slaMinutes,
      assignedQueue: input.severity === 'p1' ? 'Madurai-Rapid-Ops' : 'Standard-CX',
    };
  },
};
