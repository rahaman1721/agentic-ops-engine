import { z } from 'zod';
import type { WorkflowRun } from './types.ts';

const CheckpointEnvelopeSchema = z.object({
  schemaVersion: z.literal('1.5'),
  checksum: z.string().min(4),
  savedAt: z.string(),
  run: z.object({
    runId: z.string().min(1),
    goal: z.string().min(1),
    actorId: z.string().min(1),
    actorRole: z.enum(['read_only', 'operator', 'finance_approver', 'admin']),
    status: z.enum([
      'pending',
      'running',
      'completed',
      'awaiting_human_approval',
      'blocked_by_policy',
      'failed',
    ]),
    startedAt: z.string(),
    finishedAt: z.string().optional(),
    pendingApprovalStepId: z.string().optional(),
    steps: z.array(z.any()),
  }).passthrough(),
});

export interface WorkflowCheckpointEnvelope {
  schemaVersion: '1.5';
  checksum: string;
  savedAt: string;
  run: WorkflowRun;
}

function canonicalStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function fnv1aHex(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Serializes an in-flight or paused WorkflowRun with an FNV-1a integrity checksum for safe resume.
 */
export function serializeWorkflowCheckpoint(run: WorkflowRun, savedAt = new Date().toISOString()): string {
  const canonical = canonicalStringify(run);
  const envelope: WorkflowCheckpointEnvelope = {
    schemaVersion: '1.5',
    checksum: fnv1aHex(canonical),
    savedAt,
    run,
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Parses and integrity-checks a workflow checkpoint snapshot before permitting resume execution.
 */
export function restoreWorkflowCheckpoint(rawJson: string): WorkflowRun {
  const parsedJson = JSON.parse(rawJson);
  const validated = CheckpointEnvelopeSchema.parse(parsedJson);
  const expectedChecksum = fnv1aHex(canonicalStringify(validated.run));
  if (validated.checksum !== expectedChecksum) {
    throw new Error('Checkpoint integrity mismatch: snapshot appears tampered or corrupted.');
  }
  return validated.run as WorkflowRun;
}
