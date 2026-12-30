import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TenantQuotaStore } from '../src/core/tenantQuotaStore.ts';

describe('Per-Tenant Daily Run Quota Store', () => {
  it('blocks runs once daily quota is reached and resets cleanly on the next UTC day', () => {
    const quota = new TenantQuotaStore(2);
    const day1 = Date.parse('2026-12-30T10:00:00.000Z');
    const day2 = Date.parse('2026-12-31T00:05:00.000Z');

    assert.equal(quota.consumeRunQuota('tenant-a', day1).allowed, true);
    assert.equal(quota.consumeRunQuota('tenant-a', day1).allowed, true);
    assert.equal(quota.consumeRunQuota('tenant-a', day1).allowed, false);
    assert.equal(quota.consumeRunQuota('tenant-a', day2).allowed, true);
  });
});
