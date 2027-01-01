import React, { useMemo } from 'react';
import { LockKeyhole } from 'lucide-react';
import { buildRoleCapabilityMatrix } from '../core/promptPolicyMatrix.ts';
import { summarizeTenantAudit } from '../core/tenantAuditSummary.ts';
import type { ToolRegistry } from '../core/toolRegistry.ts';
import type { WorkflowRun } from '../core/types.ts';

export function PolicyMatrixPanel({
  registry,
  runHistory,
}: {
  registry: ToolRegistry;
  runHistory: WorkflowRun[];
}) {
  const matrix = useMemo(() => buildRoleCapabilityMatrix(registry), [registry]);
  const audit = useMemo(() => summarizeTenantAudit(runHistory), [runHistory]);

  return (
    <section className="card">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <LockKeyhole size={16} /> RBAC Tool Capability Matrix &amp; Session Audit
        </h3>
        <span className="pill">
          Runs: {audit.totalRuns} · Completed: {audit.completedCount} · Blocked: {audit.blockedCount}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginTop: 12 }}>
        {matrix.map((entry) => {
          const roleStats = audit.byRole[entry.role];
          return (
            <div key={entry.role} className="step-row" style={{ margin: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{entry.role}</strong>
                <span className="pill">{entry.sideEffectingCount} mutating</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                Tools ({entry.allowedToolNames.length}): {entry.allowedToolNames.join(', ') || 'None'}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--accent)', marginTop: 6 }}>
                Session runs: {roleStats.runs} · Blocked: {roleStats.blocked}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
