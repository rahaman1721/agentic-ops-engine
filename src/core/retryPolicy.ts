export function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return /timeout|econnreset|429|502|503|504|temporarily unavailable/.test(msg);
}

export function computeBackoffDelayMs(attempt: number, baseMs = 200, maxMs = 5_000, jitterRatio = 0): number {
  if (!Number.isInteger(attempt) || attempt < 1) {
    throw new Error('Retry attempt must be an integer >= 1.');
  }
  const exp = Math.min(maxMs, baseMs * 2 ** (attempt - 1));
  const clampedJitter = Math.max(0, Math.min(1, jitterRatio));
  return Math.round(exp * (1 + clampedJitter * 0.25));
}

export async function withTransientRetry<T>(
  operation: (attempt: number) => Promise<T>,
  maxAttempts = 3,
): Promise<{ result: T; attempts: number }> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const result = await operation(attempt);
      return { result, attempts: attempt };
    } catch (err) {
      lastErr = err;
      if (attempt >= maxAttempts || !isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}
