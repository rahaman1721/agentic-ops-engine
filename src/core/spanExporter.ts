import { createHash } from 'node:crypto';
import type { WorkflowRun } from './types.ts';

export interface OtelSpanRecord {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  statusCode: 'OK' | 'ERROR' | 'UNSET';
  durationMs: number;
  attributes: Record<string, string | number | boolean>;
}

function deterministicHex(seed: string, length: number): string {
  return createHash('sha256').update(seed, 'utf8').digest('hex').slice(0, length);
}

export function exportRunAsOtelSpans(run: WorkflowRun): OtelSpanRecord[] {
  const traceId = deterministicHex(run.runId, 32);
  const rootSpanId = deterministicHex(`${run.runId}:root`, 16);

  const rootDuration = run.steps.reduce((acc, s) => acc + s.durationMs, 0);
  const spans: OtelSpanRecord[] = [
    {
      traceId,
      spanId: rootSpanId,
      name: 'workflow.execute',
      statusCode: run.status === 'completed' ? 'OK' : run.status === 'failed' || run.status === 'blocked_by_policy' ? 'ERROR' : 'UNSET',
      durationMs: rootDuration,
      attributes: {
        'ops.run_id': run.runId,
        'ops.actor_role': run.actorRole,
        'ops.step_count': run.steps.length,
      },
    },
  ];

  for (const step of run.steps) {
    spans.push({
      traceId,
      spanId: deterministicHex(`${run.runId}:${step.stepId}`, 16),
      parentSpanId: rootSpanId,
      name: `tool.${step.toolName}`,
      statusCode: step.status === 'executed' || step.status === 'cached_idempotent' ? 'OK' : 'ERROR',
      durationMs: step.durationMs,
      attributes: {
        'ops.step_id': step.stepId,
        'ops.step_status': step.status,
        'ops.policy_allowed': step.policyDecision.allowed,
      },
    });
  }

  return spans;
}
