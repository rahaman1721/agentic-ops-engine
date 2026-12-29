# Security & Guardrail Model — Agentic Ops Engine

- **Server-Side RBAC:** Tool execution is validated on every step against explicit `AgentRole` allowlists (`permissions.ts`).
- **Dynamic Approval Thresholds:** Side-effecting high-risk actions (e.g. `finance.issueRefund > INR 5,000`) pause execution (`awaiting_human_approval`) until an explicit step approval token is granted.
- **Prompt Injection Defense:** `scanForPromptInjection()` detects instruction overrides, role hijacks, SQL injection probes, and secret exfiltration before planning begins.
- **Zero-Secret Trace Redaction:** `redactSensitiveFields()` scrubs passwords, API keys, and bearer tokens from step trace logs before persistence.
- **Idempotency Ledger:** Guarantees financial/restock steps run at most once across workflow retries or resumes.
