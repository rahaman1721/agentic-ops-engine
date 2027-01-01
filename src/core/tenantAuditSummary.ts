import type { AgentRole, WorkflowRun } from './types.ts';

export interface RoleRunSummary {
  runs: number;
  blocked: number;
  completed: number;
}

export interface TenantAuditRollup {
  totalRuns: number;
  completedCount: number;
  pendingApprovalCount: number;
  blockedCount: number;
  totalStepDurationMs: number;
  byRole: Record<AgentRole, RoleRunSummary>;
}

export function summarizeTenantAudit(runs: WorkflowRun[]): TenantAuditRollup {
  const byRole: Record<AgentRole, RoleRunSummary> = {
    read_only: { runs: 0, blocked: 0, completed: 0 },
    operator: { runs: 0, blocked: 0, completed: 0 },
    finance_approver: { runs: 0, blocked: 0, completed: 0 },
    admin: { runs: 0, blocked: 0, completed: 0 },
  };

  let completedCount = 0;
  let pendingApprovalCount = 0;
  let blockedCount = 0;
  let totalStepDurationMs = 0;

  for (const run of runs) {
    const bucket = byRole[run.actorRole];
    bucket.runs += 1;

    if (run.status === 'completed') {
      completedCount += 1;
      bucket.completed += 1;
    } else if (run.status === 'awaiting_human_approval') {
      pendingApprovalCount += 1;
    } else if (run.status === 'blocked_by_policy') {
      blockedCount += 1;
      bucket.blocked += 1;
    }

    for (const step of run.steps) {
      totalStepDurationMs += Math.max(0, step.durationMs);
    }
  }

  return {
    totalRuns: runs.length,
    completedCount,
    pendingApprovalCount,
    blockedCount,
    totalStepDurationMs,
    byRole,
  };
}
