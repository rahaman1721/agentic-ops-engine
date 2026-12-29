import { IdempotencyLedger } from './idempotencyLedger.ts';
import { redactSensitiveFields } from './injectionShield.ts';
import { evaluateToolPolicy } from './permissions.ts';
import type { ExecutionContext, StepTraceEntry, ToolDefinition } from './types.ts';

export class ToolRegistry {
  private readonly tools = new Map<string, ToolDefinition<any, any>>();

  register<TInput, TOutput>(tool: ToolDefinition<TInput, TOutput>): this {
    if (this.tools.has(tool.name)) {
      throw new Error(`Duplicate tool registration attempted for "${tool.name}".`);
    }
    this.tools.set(tool.name, tool);
    return this;
  }

  get(name: string): ToolDefinition<any, any> | undefined {
    return this.tools.get(name);
  }

  list(): ToolDefinition<any, any>[] {
    return Array.from(this.tools.values());
  }

  async invoke(params: {
    stepId: string;
    toolName: string;
    rawInput: unknown;
    idempotencyKey: string;
    ctx: ExecutionContext;
    ledger: IdempotencyLedger;
  }): Promise<StepTraceEntry> {
    const start = Date.now();
    const tool = this.tools.get(params.toolName);
    const inputRedacted = redactSensitiveFields(params.rawInput);

    if (!tool) {
      return {
        stepId: params.stepId,
        toolName: params.toolName,
        idempotencyKey: params.idempotencyKey,
        inputRedacted,
        status: 'failed',
        policyDecision: { allowed: false, requiresApproval: false, reason: 'Tool does not exist in registry.' },
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
        error: `Unknown tool "${params.toolName}".`,
      };
    }

    const parsed = tool.inputSchema.safeParse(params.rawInput);
    if (!parsed.success) {
      return {
        stepId: params.stepId,
        toolName: params.toolName,
        idempotencyKey: params.idempotencyKey,
        inputRedacted,
        status: 'failed',
        policyDecision: { allowed: false, requiresApproval: false, reason: 'Zod input contract validation failed.' },
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
        error: parsed.error.issues[0]?.message ?? 'Invalid tool arguments.',
      };
    }

    const policy = evaluateToolPolicy(tool, parsed.data, params.ctx, params.stepId);
    if (!policy.allowed) {
      return {
        stepId: params.stepId,
        toolName: params.toolName,
        idempotencyKey: params.idempotencyKey,
        inputRedacted,
        status: policy.requiresApproval ? 'awaiting_approval' : 'blocked',
        policyDecision: policy,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      };
    }

    if (tool.sideEffecting && params.ledger.has(params.idempotencyKey)) {
      const cached = params.ledger.get(params.idempotencyKey)!;
      return {
        stepId: params.stepId,
        toolName: params.toolName,
        idempotencyKey: params.idempotencyKey,
        inputRedacted,
        output: cached.output,
        status: 'cached_idempotent',
        policyDecision: policy,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      };
    }

    try {
      const output = params.ctx.dryRun
        ? { dryRun: true, tool: params.toolName, validatedInput: inputRedacted }
        : await tool.execute(parsed.data, params.ctx);

      if (tool.sideEffecting && !params.ctx.dryRun) {
        params.ledger.set(params.idempotencyKey, params.toolName, output);
      }

      return {
        stepId: params.stepId,
        toolName: params.toolName,
        idempotencyKey: params.idempotencyKey,
        inputRedacted,
        output,
        status: 'executed',
        policyDecision: policy,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      };
    } catch (err) {
      return {
        stepId: params.stepId,
        toolName: params.toolName,
        idempotencyKey: params.idempotencyKey,
        inputRedacted,
        status: 'failed',
        policyDecision: policy,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Execution failure.',
      };
    }
  }
}
