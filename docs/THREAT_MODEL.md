# Threat Model — Agentic Ops Engine

| Threat | Mitigation Implemented | Verification |
| :--- | :--- | :--- |
| Prompt injection / system override | `scanForPromptInjection()` rejects instruction overrides, role hijacks & secret dumps before planning | `tests/injectionShield.test.ts` |
| Unauthorized tool invocation | `evaluateToolPolicy()` enforces explicit `requiredRoles` allowlist per tool | `tests/permissions.test.ts` |
| Unapproved high-value refunds | Dynamic `evaluateApproval()` pauses any refund `> INR 5,000` until step approval ID is passed | `tests/plannerReplay.test.ts` |
| Duplicate side-effects on retry | `IdempotencyLedger` caches completed side-effecting steps (`cached_idempotent`) | `tests/idempotency.test.ts` |
| Secrets leaked in execution trace | `redactSensitiveFields()` replaces `apiKey`, `token`, `password`, and phone numbers | `tests/injectionShield.test.ts` |
