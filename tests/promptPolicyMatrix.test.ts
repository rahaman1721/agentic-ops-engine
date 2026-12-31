import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultOpsRegistry } from '../src/core/plannerEngine.ts';
import { buildRoleCapabilityMatrix } from '../src/core/promptPolicyMatrix.ts';

describe('Role-to-Tool Capability Audit Matrix', () => {
  it('verifies read_only role holds zero side-effecting write permissions', () => {
    const matrix = buildRoleCapabilityMatrix(createDefaultOpsRegistry());
    const readOnly = matrix.find((m) => m.role === 'read_only');
    const admin = matrix.find((m) => m.role === 'admin');

    assert.equal(readOnly?.sideEffectingCount, 0);
    assert.ok((admin?.sideEffectingCount ?? 0) >= 3);
  });
});
