import type { RiskTier } from './types.ts';

const STEP_BASE_COST_INR: Record<RiskTier, number> = {
  low: 0.15,
  medium: 0.45,
  high: 1.25,
  critical: 2.5,
};

export interface WorkflowCostEstimate {
  stepCount: number;
  estimatedTokenAndToolCostInr: number;
  withinCap: boolean;
}

export function estimateWorkflowEnvelopeCost(
  riskTiers: RiskTier[],
  maxCostCapInr = 25,
): WorkflowCostEstimate {
  const total = riskTiers.reduce((sum, tier) => sum + (STEP_BASE_COST_INR[tier] ?? 0.5), 0);
  const rounded = Math.round((total + Number.EPSILON) * 100) / 100;
  return {
    stepCount: riskTiers.length,
    estimatedTokenAndToolCostInr: rounded,
    withinCap: rounded <= maxCostCapInr,
  };
}
