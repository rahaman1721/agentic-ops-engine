import type { WorkflowRun } from './types.ts';

export interface DeadLetterRecord {
  runId: string;
  actorId: string;
  status: WorkflowRun['status'];
  goalPreview: string;
  failedTools: string[];
  enqueuedAt: string;
}

export class DeadLetterQueue {
  private readonly records = new Map<string, DeadLetterRecord>();
  private readonly maxCapacity: number;

  constructor(maxCapacity = 100) {
    this.maxCapacity = maxCapacity;
  }

  enqueueIfUnsuccessful(run: WorkflowRun): boolean {
    if (run.status !== 'failed' && run.status !== 'blocked_by_policy') {
      return false;
    }
    if (this.records.size >= this.maxCapacity && !this.records.has(run.runId)) {
      const oldestKey = this.records.keys().next().value;
      if (oldestKey) this.records.delete(oldestKey);
    }
    const failedTools = run.steps
      .filter((s) => s.status === 'failed' || s.status === 'blocked')
      .map((s) => s.toolName);

    this.records.set(run.runId, {
      runId: run.runId,
      actorId: run.actorId,
      status: run.status,
      goalPreview: run.goal.slice(0, 80),
      failedTools,
      enqueuedAt: run.finishedAt ?? new Date().toISOString(),
    });
    return true;
  }

  list(): DeadLetterRecord[] {
    return Array.from(this.records.values()).reverse();
  }

  acknowledgeAndRemove(runId: string): boolean {
    return this.records.delete(runId);
  }
}
