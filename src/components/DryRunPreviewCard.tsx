import React from 'react';
import { Eye } from 'lucide-react';
import type { DryRunSimulationResult } from '../core/dryRunSimulator.ts';

export function DryRunPreviewCard({ preview }: { preview: DryRunSimulationResult | null }) {
  if (!preview) return null;

  return (
    <section className="card" style={{ borderColor: 'var(--accent)' }}>
      <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Eye size={16} /> Non-Mutating Dry-Run Plan Preview
      </h3>
      {preview.injectionFlagged ? (
        <div style={{ color: 'var(--danger)', fontWeight: 700, fontSize: 13 }}>
          Blocked by Prompt-Injection Shield prior to step planning.
        </div>
      ) : (
        preview.steps.map((s) => (
          <div key={s.stepId} className="step-row">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>
                {s.stepId} — {s.toolName}
              </strong>
              <span className="pill" style={{ color: s.allowed ? 'var(--accent)' : 'var(--warn)' }}>
                {s.allowed ? 'READY' : s.requiresApproval ? 'APPROVAL GATE' : 'RBAC BLOCKED'} · {s.riskTier.toUpperCase()}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>{s.reason}</div>
          </div>
        ))
      )}
    </section>
  );
}
