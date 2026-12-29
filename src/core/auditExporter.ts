import { redactSensitiveFields } from './injectionShield.ts';
import { analyzeRunTrace } from './replayEngine.ts';
import type { WorkflowRun } from './types.ts';

export function exportRunsAsJsonl(runs: WorkflowRun[]): string {
  return runs
    .map((run) => {
      const metrics = analyzeRunTrace(run);
      return JSON.stringify(
        redactSensitiveFields({
          runId: run.runId,
          actorId: run.actorId,
          actorRole: run.actorRole,
          status: run.status,
          integrityHash: metrics.integrityHash,
          stepCount: metrics.totalSteps,
          startedAt: run.startedAt,
          finishedAt: run.finishedAt ?? null,
          steps: run.steps.map((s) => ({
            stepId: s.stepId,
            toolName: s.toolName,
            status: s.status,
            durationMs: s.durationMs,
          })),
        }),
      );
    })
    .join('\n');
}

export function exportRunAsMarkdownReport(run: WorkflowRun): string {
  const metrics = analyzeRunTrace(run);
  const lines = [
    `# Workflow Audit Report: \`${run.runId}\``,
    `- **Actor:** \`${run.actorId}\` (\`${run.actorRole}\`)`,
    `- **Status:** \`${run.status}\``,
    `- **Trace Hash:** \`${metrics.integrityHash}\``,
    `- **Steps Executed / Cached:** ${metrics.executedCount} / ${metrics.cachedIdempotentCount}`,
    '',
    '| Step | Tool | Status | Policy Decision |',
    '| :--- | :--- | :--- | :--- |',
    ...run.steps.map(
      (s) => `| \`${s.stepId}\` | \`${s.toolName}\` | \`${s.status}\` | ${s.policyDecision.reason.replace(/\|/g, '/')} |`,
    ),
  ];
  return lines.join('\n');
}
