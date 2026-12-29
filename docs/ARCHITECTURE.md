# Architecture — Agentic Ops Engine

```
  Goal + Role ──▶ scanForPromptInjection() ──▶ [Block if unsafe]
                           │
                           ▼
                 planOpsStepsFromGoal()
                           │
                           ▼
       ToolRegistry.invoke() ──▶ Zod schema check
            │
            ├──▶ evaluateToolPolicy() (RBAC + amount > INR 5,000 gate)
            │         └──▶ [Pause: awaiting_human_approval]
            │
            ├──▶ IdempotencyLedger lookup (step run once across resumes)
            │
            └──▶ Execute tool & redact secrets from StepTraceEntry
                           │
                           ▼
               analyzeRunTrace() (FNV-1a hash + metrics)
```
