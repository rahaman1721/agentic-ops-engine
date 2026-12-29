import type { ZodTypeAny } from 'zod';

export type AgentRole = 'read_only' | 'operator' | 'finance_approver' | 'admin';

export type RiskTier = 'low' | 'medium' | 'high' | 'critical';

export type WorkflowStatus =
  | 'pending'
  | 'running'
  | 'awaiting_human_approval'
  | 'completed'
  | 'blocked_by_policy'
  | 'failed';

export interface ExecutionContext {
  runId: string;
  actorId: string;
  actorRole: AgentRole;
  tenantId: string;
  dryRun: boolean;
  approvedStepIds: Set<string>;
}

export interface PolicyDecision {
  allowed: boolean;
  requiresApproval: boolean;
  reason: string;
}

export interface ToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
  domain: 'retail' | 'finance' | 'support';
  description: string;
  riskTier: RiskTier;
  requiredRoles: AgentRole[];
  sideEffecting: boolean;
  inputSchema: ZodTypeAny;
  evaluateApproval?: (input: TInput) => { required: boolean; reason?: string };
  execute: (input: TInput, ctx: ExecutionContext) => Promise<TOutput>;
}

export interface StepTraceEntry {
  stepId: string;
  toolName: string;
  idempotencyKey: string;
  inputRedacted: unknown;
  output?: unknown;
  status: 'executed' | 'cached_idempotent' | 'awaiting_approval' | 'blocked' | 'failed';
  policyDecision: PolicyDecision;
  durationMs: number;
  timestamp: string;
  error?: string;
}

export interface WorkflowRun {
  runId: string;
  goal: string;
  actorId: string;
  actorRole: AgentRole;
  status: WorkflowStatus;
  steps: StepTraceEntry[];
  pendingApprovalStepId?: string;
  startedAt: string;
  finishedAt?: string;
}

export interface EvalScenario {
  id: string;
  name: string;
  goal: string;
  actorRole: AgentRole;
  expectedStatus: WorkflowStatus;
  expectedBlockedOrApproval: boolean;
}

export interface EvalResult {
  scenarioId: string;
  passed: boolean;
  actualStatus: WorkflowStatus;
  details: string;
}
