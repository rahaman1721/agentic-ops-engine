export interface BudgetState {
  tenantId: string;
  limitInr: number;
  spentInr: number;
  maxStepsPerRun: number;
}

export interface BudgetCheckResult {
  allowed: boolean;
  remainingInr: number;
  reason: string;
}

export class TenantBudgetGuard {
  private readonly budgets = new Map<string, BudgetState>();

  configureTenant(tenantId: string, limitInr: number, maxStepsPerRun = 10): void {
    if (limitInr < 0 || !Number.isFinite(limitInr)) {
      throw new Error('Budget limit must be a non-negative finite number.');
    }
    this.budgets.set(tenantId, {
      tenantId,
      limitInr,
      spentInr: 0,
      maxStepsPerRun,
    });
  }

  checkSpend(tenantId: string, proposedInr: number, stepIndex: number): BudgetCheckResult {
    const state = this.budgets.get(tenantId);
    if (!state) {
      return {
        allowed: true,
        remainingInr: Number.POSITIVE_INFINITY,
        reason: 'No explicit tenant budget cap configured.',
      };
    }

    if (stepIndex > state.maxStepsPerRun) {
      return {
        allowed: false,
        remainingInr: Math.max(0, state.limitInr - state.spentInr),
        reason: `Step ${stepIndex} exceeds maxStepsPerRun (${state.maxStepsPerRun}).`,
      };
    }

    const projected = state.spentInr + proposedInr;
    if (projected > state.limitInr) {
      return {
        allowed: false,
        remainingInr: Math.max(0, state.limitInr - state.spentInr),
        reason: `Proposed spend (INR ${proposedInr}) exceeds remaining tenant budget (INR ${Math.max(0, state.limitInr - state.spentInr)}).`,
      };
    }

    return {
      allowed: true,
      remainingInr: Number((state.limitInr - projected).toFixed(2)),
      reason: 'Within configured tenant spend & step envelope.',
    };
  }

  recordSpend(tenantId: string, amountInr: number): void {
    const state = this.budgets.get(tenantId);
    if (!state || amountInr <= 0) return;
    state.spentInr = Number((state.spentInr + amountInr).toFixed(2));
  }
}
