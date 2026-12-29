# Agentic Ops Engine

> **Production-Pattern AI Workflow Runtime: RBAC Tool Contracts, Human-in-the-Loop Approvals, Prompt-Injection Shield, Idempotent Trace Replay & Automated Evals**

## Architecture & Guarantees

1. **Server-Side RBAC & Dynamic Approval Gates (`src/core/permissions.ts`):** Every tool validates the caller role (`read_only`, `operator`, `finance_approver`, `admin`) and checks dynamic value thresholds (e.g., refunds `> INR 5,000` automatically pause in `awaiting_human_approval`).
2. **Idempotent Execution Ledger (`src/core/idempotencyLedger.ts`):** Resuming paused or retried runs never re-executes side-effecting billing/restock operations (`cached_idempotent`).
3. **Adversarial Prompt-Injection Shield (`src/core/injectionShield.ts`):** Blocks instruction overrides, secret exfiltration probes, and SQL probes before tool planning; scrubs credentials from step traces.
4. **Automated Regression & Adversarial Eval Harness (`src/core/evalHarness.ts`):** Verifies RBAC enforcement, approval gates, SLA routing, and injection resistance across CI runs.
5. **Interactive Trace Console (`src/ui/App.tsx`):** React 19 + TypeScript + Vite 8 dashboard to execute workflows, inspect trace hashes, approve paused high-risk steps, and run the eval harness live.

## Quick Start

```bash
npm install
npm run typecheck
npm test
npm run build
```
