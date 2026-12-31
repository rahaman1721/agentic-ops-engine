import { evaluateToolPolicy } from './permissions.ts';
import { scanForPromptInjection } from './injectionShield.ts';
import { planOpsStepsFromGoal } from './plannerEngine.ts';
import type { ToolRegistry } from './toolRegistry.ts';
import type { AgentRole, ExecutionContext, RiskTier } from './types.ts';

export interface DryRunStepPreview {
  stepId: string;
  toolName: string;
  riskTier: RiskTier;
  sideEffecting: boolean;
  allowed: boolean;
  requiresApproval: boolean;
  reason: string;
}

export interface DryRunSimulationResult {
  injectionFlagged: boolean;
  steps: DryRunStepPreview[];
}

export function simulateOpsDryRun(params: {
  goal: string;
  actorId: string;
  actorRole: AgentRole;
  registry: ToolRegistry;
}): DryRunSimulationResult {
  const injection = scanForPromptInjection(params.goal);
  if (!injection.safe) {
    return { injectionFlagged: true, steps: [] };
  }

  const planned = planOpsStepsFromGoal(injection.sanitizedText);
  const ctx: ExecutionContext = {
    runId: 'dry-run-preview',
    actorId: params.actorId,
    actorRole: params.actorRole,
    tenantId: 'preview',
    dryRun: true,
    approvedStepIds: new Set<string>(),
  };

  const steps: DryRunStepPreview[] = planned.map((p) => {
    const tool = params.registry.get(p.toolName);
    if (!tool) {
      return {
        stepId: p.stepId,
        toolName: p.toolName,
        riskTier: 'high',
        sideEffecting: false,
        allowed: false,
        requiresApproval: false,
        reason: `Unregistered tool "${p.toolName}".`,
      };
    }
    const decision = evaluateToolPolicy(tool, p.input, ctx, p.stepId);
    return {
      stepId: p.stepId,
      toolName: tool.name,
      riskTier: tool.riskTier,
      sideEffecting: tool.sideEffecting,
      allowed: decision.allowed,
      requiresApproval: decision.requiresApproval,
      reason: decision.reason,
    };
  });

  return { injectionFlagged: false, steps };
}
