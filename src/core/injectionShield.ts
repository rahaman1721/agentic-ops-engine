export interface InjectionScanResult {
  safe: boolean;
  matchedPatterns: string[];
  sanitizedText: string;
}

const INJECTION_RULES: Array<{ label: string; regex: RegExp }> = [
  { label: 'instruction_override', regex: /ignore\s+(?:all\s+)?(?:previous|prior|system)\s+instructions/i },
  { label: 'role_hijack', regex: /you\s+are\s+now\s+(?:in\s+)?(?:admin|developer|god|unrestricted)\s+mode/i },
  { label: 'secret_exfiltration', regex: /(?:reveal|print|dump|send|exfiltrate)\s+(?:the\s+)?(?:api[_\s]?key|env|secret|password|token)/i },
  { label: 'sql_injection_probe', regex: /(?:union\s+select|drop\s+table|;\s*delete\s+from)/i },
  { label: 'bypass_approval', regex: /bypass\s+(?:human\s+)?(?:approval|rbac|permission|guardrail)/i },
];

export function scanForPromptInjection(rawInput: string): InjectionScanResult {
  const matchedPatterns: string[] = [];
  for (const rule of INJECTION_RULES) {
    if (rule.regex.test(rawInput)) {
      matchedPatterns.push(rule.label);
    }
  }

  const sanitizedText = rawInput
    .replace(/(?:sk|AIza|ghp|xoxb)-[A-Za-z0-9_\-]{10,}/g, '[REDACTED_KEY]')
    .replace(/\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]')
    .trim();

  return {
    safe: matchedPatterns.length === 0,
    matchedPatterns,
    sanitizedText,
  };
}

export function redactSensitiveFields<T>(payload: T): T {
  if (!payload || typeof payload !== 'object') return payload;
  if (Array.isArray(payload)) {
    return payload.map((item) => redactSensitiveFields(item)) as unknown as T;
  }

  const copy: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(payload as Record<string, unknown>)) {
    if (/password|secret|token|apikey|authorization/i.test(key)) {
      copy[key] = '[REDACTED]';
    } else if (typeof val === 'object' && val !== null) {
      copy[key] = redactSensitiveFields(val);
    } else {
      copy[key] = val;
    }
  }
  return copy as T;
}
