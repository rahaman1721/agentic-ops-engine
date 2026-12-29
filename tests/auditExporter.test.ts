import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { exportRunAsMarkdownReport, exportRunsAsJsonl } from '../src/core/auditExporter.ts';
import { executeOpsWorkflow } from '../src/core/plannerEngine.ts';

describe('JSONL & Markdown Audit Trail Exporter', () => {
  it('exports redacted JSONL and Markdown audit tables cleanly', async () => {
    const run = await executeOpsWorkflow({
      runId: 'run-audit-export',
      goal: 'Urgent enterprise escalation for ORD-9041 delayed package',
      actorId: 'ops-lead',
      actorRole: 'operator',
    });

    const jsonl = exportRunsAsJsonl([run]);
    const parsed = JSON.parse(jsonl);
    assert.equal(parsed.runId, 'run-audit-export');
    assert.match(parsed.integrityHash, /^fnv1a-/);

    const md = exportRunAsMarkdownReport(run);
    assert.match(md, /# Workflow Audit Report: `run-audit-export`/);
    assert.match(md, /retail\.lookupOrder/);
  });
});
