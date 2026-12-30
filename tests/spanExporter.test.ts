import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { exportRunAsOtelSpans } from '../src/core/spanExporter.ts';
import type { WorkflowRun } from '../src/core/types.ts';

describe('W3C / OpenTelemetry Workflow Span Exporter', () => {
  it('emits 32-hex traceId root span and child spans per workflow step', () => {
    const run: WorkflowRun = {
      runId: 'run-otel-99',
      goal: 'Restock SKU',
      actorId: 'op-99',
      actorRole: 'operator',
      status: 'completed',
      startedAt: '2026-12-30T00:00:00.000Z',
      steps: [
        {
          stepId: 'step-1',
          toolName: 'retail_check_inventory',
          idempotencyKey: 'k-1',
          inputRedacted: {},
          status: 'executed',
          policyDecision: { allowed: true, requiresApproval: false, reason: 'ok' },
          durationMs: 18,
          timestamp: '2026-12-30T00:00:00.000Z',
        },
      ],
    };

    const spans = exportRunAsOtelSpans(run);
    assert.equal(spans.length, 2);
    assert.match(spans[0]!.traceId, /^[0-9a-f]{32}$/);
    assert.equal(spans[1]!.parentSpanId, spans[0]!.spanId);
    assert.equal(spans[1]!.name, 'tool.retail_check_inventory');
  });
});
