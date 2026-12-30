export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

interface CircuitEntry {
  failures: number;
  state: CircuitState;
  openedAtMs: number;
}

export class ToolCircuitBreaker {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly circuits = new Map<string, CircuitEntry>();

  constructor(failureThreshold = 3, cooldownMs = 30_000) {
    if (failureThreshold < 1 || cooldownMs < 100) {
      throw new Error('Circuit breaker requires failureThreshold >= 1 and cooldownMs >= 100.');
    }
    this.failureThreshold = failureThreshold;
    this.cooldownMs = cooldownMs;
  }

  canExecute(toolName: string, nowMs = Date.now()): { allowed: boolean; state: CircuitState } {
    const entry = this.circuits.get(toolName);
    if (!entry) return { allowed: true, state: 'CLOSED' };

    if (entry.state === 'OPEN') {
      if (nowMs - entry.openedAtMs >= this.cooldownMs) {
        entry.state = 'HALF_OPEN';
        return { allowed: true, state: 'HALF_OPEN' };
      }
      return { allowed: false, state: 'OPEN' };
    }

    return { allowed: true, state: entry.state };
  }

  recordSuccess(toolName: string): void {
    this.circuits.set(toolName, { failures: 0, state: 'CLOSED', openedAtMs: 0 });
  }

  recordFailure(toolName: string, nowMs = Date.now()): CircuitState {
    const entry = this.circuits.get(toolName) ?? { failures: 0, state: 'CLOSED', openedAtMs: 0 };
    entry.failures += 1;
    if (entry.failures >= this.failureThreshold || entry.state === 'HALF_OPEN') {
      entry.state = 'OPEN';
      entry.openedAtMs = nowMs;
    }
    this.circuits.set(toolName, entry);
    return entry.state;
  }

  snapshot(): Array<{ toolName: string; state: CircuitState; failures: number }> {
    return Array.from(this.circuits.entries()).map(([toolName, e]) => ({
      toolName,
      state: e.state,
      failures: e.failures,
    }));
  }
}
