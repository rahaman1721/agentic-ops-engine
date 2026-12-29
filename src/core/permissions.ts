import type { ExecutionContext, PolicyDecision, ToolDefinition } from './types.ts';

/**
 * Evaluates server-side RBAC, risk tier, and financial/destructive human-approval rules
 * before any tool invocation executes.
 */
export function evaluateToolPolicy<TInput>(
  tool: ToolDefinition<TInput, unknown>,
  input: TInput,
  ctx: ExecutionContext,
  stepId: string,
): PolicyDecision {
  if (!tool.requiredRoles.includes(ctx.actorRole)) {
    return {
      allowed: false,
      requiresApproval: false,
      reason: `Role "${ctx.actorRole}" is not authorized to invoke "${tool.name}" (requires: ${tool.requiredRoles.join(', ')}).`,
    };
  }

  const dynamicApproval = tool.evaluateApproval ? tool.evaluateApproval(input) : { required: false };
  const needsGate = tool.riskTier === 'critical' || dynamicApproval.required;

  if (needsGate && !ctx.approvedStepIds.has(stepId)) {
    return {
      allowed: false,
      requiresApproval: true,
      reason:
        dynamicApproval.reason ??
        `Critical tool "${tool.name}" requires explicit human approval for step ${stepId}.`,
    };
  }

  return {
    allowed: true,
    requiresApproval: false,
    reason: 'Authorized by RBAC and risk guardrails.',
  };
}
