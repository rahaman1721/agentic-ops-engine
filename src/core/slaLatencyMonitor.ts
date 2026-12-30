import type { WorkflowRun } from './types.ts';

export interface LatencySummary {
  sampleCount: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  withinSlaBudget: boolean;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx]!;
}

export function evaluateStepLatencySla(runs: WorkflowRun[], p95BudgetMs = 250): LatencySummary {
  const durations = runs
    .flatMap((r) => r.steps.map((s) => s.durationMs))
    .filter((d) => Number.isFinite(d) && d >= 0)
    .sort((a, b) => a - b);

  if (durations.length === 0) {
    return { sampleCount: 0, p50Ms: 0, p95Ms: 0, maxMs: 0, withinSlaBudget: true };
  }

  const p50Ms = percentile(durations, 50);
  const p95Ms = percentile(durations, 95);
  const maxMs = durations[durations.length - 1]!;

  return {
    sampleCount: durations.length,
    p50Ms,
    p95Ms,
    maxMs,
    withinSlaBudget: p95Ms <= p95BudgetMs,
  };
}
