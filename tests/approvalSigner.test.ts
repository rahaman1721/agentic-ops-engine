import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { issueSignedApprovalGrant, verifySignedApprovalGrant } from '../src/core/approvalSigner.ts';

describe('Signed Human-Approval Grant Tokens', () => {
  it('enforces approver role and verifies HMAC signature with expiry check', () => {
    const secret = 'test-signing-key-2026';
    assert.throws(
      () =>
        issueSignedApprovalGrant({
          runId: 'r1',
          stepId: 's1',
          approverId: 'op1',
          approverRole: 'operator',
          secret,
        }),
      /Only finance_approver or admin/,
    );

    const grant = issueSignedApprovalGrant({
      runId: 'r1',
      stepId: 's1',
      approverId: 'fin1',
      approverRole: 'finance_approver',
      ttlMs: 60_000,
      nowMs: 1_000_000,
      secret,
    });

    assert.equal(verifySignedApprovalGrant(grant, 'r1', 's1', secret, 1_010_000).valid, true);
    assert.equal(verifySignedApprovalGrant(grant, 'r1', 's1', secret, 1_070_000).valid, false);
    assert.equal(verifySignedApprovalGrant({ ...grant, stepId: 's2' }, 'r1', 's1', secret, 1_010_000).valid, false);
  });
});
