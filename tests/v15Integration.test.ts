import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { executeWithTimeout } from '../src/core/toolTimeoutGuard.ts';
import { verifyPlanGrounding } from '../src/core/hallucinationGuard.ts';
import { serializeWorkflowCheckpoint, restoreWorkflowCheckpoint } from '../src/core/workflowCheckpoint.ts';
import { summarizeTenantAudit } from '../src/core/tenantAuditSummary.ts';
import { executeOpsWorkflow } from '../src/core/plannerEngine.ts';

describe('v1.5 Resilience, Grounding, Checkpoint & Audit Integration', () => {
  it('grounds args, executes bounded workflow, checkpoints run, and rolls up tenant telemetry', async () => {
    const goal = 'Process refund of INR 12400 for ORD-9041 (damaged unit)';
    const grounding = verifyPlanGrounding({
      goal,
      plannedArgs: { orderId: 'ORD-9041', amountInr: 12400 },
    });
    assert.equal(grounding.grounded, true);

    const exec = await executeWithTimeout('executeOpsWorkflow', 1000, () =>
      executeOpsWorkflow({
        runId: 'run-v15-e2e',
        goal,
        actorId: 'finance-1',
        actorRole: 'finance_approver',
      }),
    );

    const snapshot = serializeWorkflowCheckpoint(exec.value);
    const restored = restoreWorkflowCheckpoint(snapshot);
    const audit = summarizeTenantAudit([restored]);

    assert.equal(exec.timedOut, false);
    assert.equal(audit.totalRuns, 1);
    assert.equal(audit.pendingApprovalCount + audit.completedCount, 1);
    assert.equal(audit.byRole.finance_approver.runs, 1);
  });
});
