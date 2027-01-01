export class ToolTimeoutError extends Error {
  public readonly toolName: string;
  public readonly timeoutMs: number;

  constructor(toolName: string, timeoutMs: number) {
    super(`Tool "${toolName}" exceeded deadline of ${timeoutMs}ms`);
    this.name = 'ToolTimeoutError';
    this.toolName = toolName;
    this.timeoutMs = timeoutMs;
  }
}

export interface TimeoutExecutionResult<T> {
  value: T;
  durationMs: number;
  timedOut: false;
}

/**
 * Wraps an async tool invocation with a strict execution deadline and cleans up the timer on settle.
 */
export async function executeWithTimeout<T>(
  toolName: string,
  timeoutMs: number,
  operation: () => Promise<T>,
): Promise<TimeoutExecutionResult<T>> {
  const safeTimeout = Math.max(1, Math.floor(timeoutMs));
  const start = Date.now();
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new ToolTimeoutError(toolName, safeTimeout));
    }, safeTimeout);
  });

  try {
    const value = await Promise.race([operation(), timeoutPromise]);
    return {
      value,
      durationMs: Math.max(0, Date.now() - start),
      timedOut: false,
    };
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}
