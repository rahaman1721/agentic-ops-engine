import React from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import type { CircuitState } from '../core/circuitBreaker.ts';

export function ResilienceMetricsBar({
  p95Ms,
  quotaRemaining,
  dlqCount,
  circuits,
}: {
  p95Ms: number;
  quotaRemaining: number;
  dlqCount: number;
  circuits: Array<{ toolName: string; state: CircuitState; failures: number }>;
}) {
  const openCount = circuits.filter((c) => c.state === 'OPEN').length;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 14,
        alignItems: 'center',
      }}
    >
      <span className="pill" style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}>
        <Activity size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        Step P95: {p95Ms} ms
      </span>
      <span className="pill">
        <ShieldCheck size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        Daily Quota Left: {quotaRemaining}
      </span>
      <span className="pill">Circuit Open: {openCount}</span>
      <span className="pill" style={{ color: dlqCount > 0 ? 'var(--danger)' : 'var(--muted)' }}>
        DLQ Items: {dlqCount}
      </span>
    </div>
  );
}
