import React from 'react';
import { AlertOctagon, Check } from 'lucide-react';
import type { DeadLetterRecord } from '../core/dlqQueue.ts';

export function DeadLetterQueuePanel({
  records,
  onAcknowledge,
}: {
  records: DeadLetterRecord[];
  onAcknowledge: (runId: string) => void;
}) {
  if (records.length === 0) return null;

  return (
    <section className="card" style={{ borderColor: 'var(--danger)' }}>
      <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger)' }}>
        <AlertOctagon size={16} /> Dead-Letter Queue ({records.length})
      </h3>
      {records.map((rec) => (
        <div
          key={rec.runId}
          className="step-row"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
        >
          <div>
            <strong>{rec.runId}</strong> · <code>{rec.status}</code>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{rec.goalPreview}</div>
          </div>
          <button type="button" className="btn btn-outline" onClick={() => onAcknowledge(rec.runId)}>
            <Check size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Acknowledge
          </button>
        </div>
      ))}
    </section>
  );
}
