export class TenantQuotaStore {
  private readonly dailyLimitRuns: number;
  private readonly usage = new Map<string, { dayKey: string; count: number }>();

  constructor(dailyLimitRuns = 50) {
    if (dailyLimitRuns < 1) throw new Error('Daily run limit must be >= 1.');
    this.dailyLimitRuns = dailyLimitRuns;
  }

  private dayKey(nowMs: number): string {
    return new Date(nowMs).toISOString().slice(0, 10);
  }

  consumeRunQuota(tenantId: string, nowMs = Date.now()): { allowed: boolean; remaining: number } {
    const today = this.dayKey(nowMs);
    const entry = this.usage.get(tenantId);
    const currentCount = entry && entry.dayKey === today ? entry.count : 0;

    if (currentCount >= this.dailyLimitRuns) {
      return { allowed: false, remaining: 0 };
    }

    const nextCount = currentCount + 1;
    this.usage.set(tenantId, { dayKey: today, count: nextCount });
    return { allowed: true, remaining: this.dailyLimitRuns - nextCount };
  }
}
