import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AgentRole } from './types.ts';

export interface SignedApprovalGrant {
  runId: string;
  stepId: string;
  approverId: string;
  approverRole: AgentRole;
  expiresAtMs: number;
  signature: string;
}

export function issueSignedApprovalGrant(params: {
  runId: string;
  stepId: string;
  approverId: string;
  approverRole: AgentRole;
  ttlMs?: number;
  nowMs?: number;
  secret: string;
}): SignedApprovalGrant {
  if (params.approverRole !== 'finance_approver' && params.approverRole !== 'admin') {
    throw new Error('Only finance_approver or admin roles can sign financial approvals.');
  }
  const nowMs = params.nowMs ?? Date.now();
  const expiresAtMs = nowMs + (params.ttlMs ?? 300_000);
  const payload = `${params.runId}:${params.stepId}:${params.approverId}:${params.approverRole}:${expiresAtMs}`;
  const signature = createHmac('sha256', params.secret).update(payload, 'utf8').digest('hex');

  return {
    runId: params.runId,
    stepId: params.stepId,
    approverId: params.approverId,
    approverRole: params.approverRole,
    expiresAtMs,
    signature,
  };
}

export function verifySignedApprovalGrant(
  grant: SignedApprovalGrant,
  expectedRunId: string,
  expectedStepId: string,
  secret: string,
  nowMs = Date.now(),
): { valid: boolean; reason: string } {
  if (grant.runId !== expectedRunId || grant.stepId !== expectedStepId) {
    return { valid: false, reason: 'Approval grant scope mismatch.' };
  }
  if (nowMs > grant.expiresAtMs) {
    return { valid: false, reason: 'Approval grant expired.' };
  }
  const payload = `${grant.runId}:${grant.stepId}:${grant.approverId}:${grant.approverRole}:${grant.expiresAtMs}`;
  const expectedSig = createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
  const a = Buffer.from(expectedSig, 'hex');
  const b = Buffer.from(grant.signature, 'hex');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false, reason: 'Invalid HMAC approval signature.' };
  }
  return { valid: true, reason: 'Verified approval grant.' };
}
