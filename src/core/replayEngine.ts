import type { WorkflowRun } from './types.ts';

export interface ReplayMetrics {
  totalSteps: number;
  executedCount: number;
  cachedIdempotentCount: number;
  blockedOrPausedCount: number;
  totalDurationMs: number;
  integrityHash: string;
}

/**
 * Computes deterministic audit metrics and a lightweight integrity fingerprint for a workflow trace.
 */
export function analyzeRunTrace(run: WorkflowRun): ReplayMetrics {
  const executedCount = run.steps.filter((s) => s.status === 'executed').length;
  const cachedIdempotentCount = run.steps.filter((s) => s.status === 'cached_idempotent').length;
  const blockedOrPausedCount = run.steps.filter(
    (s) => s.status === 'blocked' || s.status === 'awaiting_approval',
  ).length;
  const totalDurationMs = run.steps.reduce((acc, s) => acc + s.durationMs, 0);

  const canonical = JSON.stringify(
    run.steps.map((s) => ({ id: s.stepId, tool: s.toolName, status: s.status })),
  );
  let hash = 2166136261;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return {
    totalSteps: run.steps.length,
    executedCount,
    cachedIdempotentCount,
    blockedOrPausedCount,
    totalDurationMs,
    integrityHash: `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`,
  };
}
