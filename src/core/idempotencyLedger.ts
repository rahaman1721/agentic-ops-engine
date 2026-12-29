export interface LedgerRecord<T = unknown> {
  key: string;
  toolName: string;
  output: T;
  recordedAt: string;
}

/**
 * Guarantees side-effecting tool steps execute at most once per idempotency key across retries.
 */
export class IdempotencyLedger {
  private readonly records = new Map<string, LedgerRecord>();

  has(key: string): boolean {
    return this.records.has(key);
  }

  get<T = unknown>(key: string): LedgerRecord<T> | undefined {
    return this.records.get(key) as LedgerRecord<T> | undefined;
  }

  set<T = unknown>(key: string, toolName: string, output: T): LedgerRecord<T> {
    const entry: LedgerRecord<T> = {
      key,
      toolName,
      output,
      recordedAt: new Date().toISOString(),
    };
    this.records.set(key, entry);
    return entry;
  }

  size(): number {
    return this.records.size;
  }

  clear(): void {
    this.records.clear();
  }
}
