export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly hits = new Map<string, number[]>();

  constructor(maxRequests: number, windowMs: number) {
    if (maxRequests < 1 || windowMs < 100) {
      throw new Error('Rate limiter requires maxRequests >= 1 and windowMs >= 100.');
    }
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  consume(actorKey: string, nowMs = Date.now()): { allowed: boolean; remaining: number; resetInMs: number } {
    const cutoff = nowMs - this.windowMs;
    const recent = (this.hits.get(actorKey) ?? []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0] ?? nowMs;
      this.hits.set(actorKey, recent);
      return {
        allowed: false,
        remaining: 0,
        resetInMs: Math.max(1, oldest + this.windowMs - nowMs),
      };
    }

    recent.push(nowMs);
    this.hits.set(actorKey, recent);
    return {
      allowed: true,
      remaining: this.maxRequests - recent.length,
      resetInMs: this.windowMs,
    };
  }
}
