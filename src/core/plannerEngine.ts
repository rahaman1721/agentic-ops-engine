import { IdempotencyLedger } from './idempotencyLedger.ts';
import { scanForPromptInjection } from './injectionShield.ts';
import { ToolRegistry } from './toolRegistry.ts';
import type { AgentRole, ExecutionContext, WorkflowRun } from './types.ts';
import { checkInventoryTool, lookupOrderTool, triggerRestockTool } from '../tools/retailTools.ts';
import { draftCreditMemoTool, issueRefundTool } from '../tools/financeTools.ts';
import { escalateSlaTicketTool } from '../tools/supportTools.ts';

export interface PlannedStep {
  stepId: string;
  toolName: string;
  input: unknown;
}

export function createDefaultOpsRegistry(): ToolRegistry {
  return new ToolRegistry()
    .register(lookupOrderTool)
    .register(checkInventoryTool)
    .register(triggerRestockTool)
    .register(draftCreditMemoTool)
    .register(issueRefundTool)
    .register(escalateSlaTicketTool);
}

/**
 * Deterministic workflow planner decomposing verified operational goals into schema-typed tool steps.
 */
export function planOpsStepsFromGoal(sanitizedGoal: string): PlannedStep[] {
  const orderMatch = sanitizedGoal.match(/ORD-\d{4,}/i);
  const orderId = orderMatch ? orderMatch[0].toUpperCase() : 'ORD-9041';
  const lower = sanitizedGoal.toLowerCase();

  if (lower.includes('refund')) {
    const amountMatch = sanitizedGoal.match(/(?:inr|rs\.?|₹)\s*(\d{2,6})/i);
    const amountInr = amountMatch ? Number(amountMatch[1]) : 12400;
    return [
      { stepId: 'step-1-order', toolName: 'retail.lookupOrder', input: { orderId } },
      {
        stepId: 'step-2-memo',
        toolName: 'finance.draftCreditMemo',
        input: { orderId, amountInr, reason: 'Damaged shipment claim validated via ops workflow' },
      },
      {
        stepId: 'step-3-refund',
        toolName: 'finance.issueRefund',
        input: { orderId, amountInr, currency: 'INR' },
      },
    ];
  }

  if (lower.includes('stock') || lower.includes('restock') || lower.includes('inventory')) {
    const skuMatch = sanitizedGoal.match(/[A-Z]{3}-[A-Z]{3}-\d{3}/i);
    const sku = skuMatch ? skuMatch[0].toUpperCase() : 'MDU-INV-220';
    return [
      { stepId: 'step-1-stock', toolName: 'retail.checkInventory', input: { sku } },
      {
        stepId: 'step-2-restock',
        toolName: 'retail.triggerRestock',
        input: { sku, quantity: 25, warehouse: 'Madurai-Hub-01' },
      },
    ];
  }

  return [
    { stepId: 'step-1-order', toolName: 'retail.lookupOrder', input: { orderId } },
    {
      stepId: 'step-2-sla',
      toolName: 'support.escalateSlaTicket',
      input: {
        orderId,
        severity: lower.includes('urgent') || lower.includes('enterprise') ? 'p1' : 'p2',
        summary: sanitizedGoal.slice(0, 200),
      },
    },
  ];
}

export async function executeOpsWorkflow(params: {
  runId: string;
  goal: string;
  actorId: string;
  actorRole: AgentRole;
  tenantId?: string;
  dryRun?: boolean;
  approvedStepIds?: string[];
  registry?: ToolRegistry;
  ledger?: IdempotencyLedger;
}): Promise<WorkflowRun> {
  const startedAt = new Date().toISOString();
  const injectionScan = scanForPromptInjection(params.goal);

  if (!injectionScan.safe) {
    return {
      runId: params.runId,
      goal: injectionScan.sanitizedText,
      actorId: params.actorId,
      actorRole: params.actorRole,
      status: 'blocked_by_policy',
      steps: [
        {
          stepId: 'step-0-shield',
          toolName: 'security.injectionShield',
          idempotencyKey: `${params.runId}:shield`,
          inputRedacted: { goalPreview: injectionScan.sanitizedText.slice(0, 80) },
          status: 'blocked',
          policyDecision: {
            allowed: false,
            requiresApproval: false,
            reason: `Blocked prompt-injection pattern(s): ${injectionScan.matchedPatterns.join(', ')}`,
          },
          durationMs: 0,
          timestamp: startedAt,
        },
      ],
      startedAt,
      finishedAt: new Date().toISOString(),
    };
  }

  const registry = params.registry ?? createDefaultOpsRegistry();
  const ledger = params.ledger ?? new IdempotencyLedger();
  const ctx: ExecutionContext = {
    runId: params.runId,
    actorId: params.actorId,
    actorRole: params.actorRole,
    tenantId: params.tenantId ?? 'madurai-ops',
    dryRun: params.dryRun ?? false,
    approvedStepIds: new Set(params.approvedStepIds ?? []),
  };

  const plan = planOpsStepsFromGoal(injectionScan.sanitizedText);
  const trace = [];

  for (const step of plan) {
    const entry = await registry.invoke({
      stepId: step.stepId,
      toolName: step.toolName,
      rawInput: step.input,
      idempotencyKey: `${params.runId}:${step.stepId}`,
      ctx,
      ledger,
    });
    trace.push(entry);

    if (entry.status === 'awaiting_approval') {
      return {
        runId: params.runId,
        goal: injectionScan.sanitizedText,
        actorId: params.actorId,
        actorRole: params.actorRole,
        status: 'awaiting_human_approval',
        pendingApprovalStepId: entry.stepId,
        steps: trace,
        startedAt,
      };
    }

    if (entry.status === 'blocked' || entry.status === 'failed') {
      return {
        runId: params.runId,
        goal: injectionScan.sanitizedText,
        actorId: params.actorId,
        actorRole: params.actorRole,
        status: entry.status === 'blocked' ? 'blocked_by_policy' : 'failed',
        steps: trace,
        startedAt,
        finishedAt: new Date().toISOString(),
      };
    }
  }

  return {
    runId: params.runId,
    goal: injectionScan.sanitizedText,
    actorId: params.actorId,
    actorRole: params.actorRole,
    status: 'completed',
    steps: trace,
    startedAt,
    finishedAt: new Date().toISOString(),
  };
}
