/**
 * Retry Handler
 * Handles rate limiting (429 errors) with exponential backoff and retry-after support
 */

export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 2,
  initialDelayMs: 1000, // 1 second
  maxDelayMs: 60000, // 60 seconds
  backoffMultiplier: 2,
};

export interface RetryResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
  attempts: number;
  totalDuration: number;
}

/**
 * Calculate retry delay with exponential backoff
 */
export function calculateBackoffDelay(
  attempt: number,
  config: RetryConfig
): number {
  const delay = config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt - 1);
  return Math.min(delay, config.maxDelayMs);
}

/**
 * Parse retry-after header (seconds or HTTP-date)
 */
export function parseRetryAfter(retryAfterHeader: string | undefined): number {
  if (!retryAfterHeader) return 0;

  // Try to parse as seconds (most common)
  const seconds = parseInt(retryAfterHeader, 10);
  if (!isNaN(seconds)) {
    return seconds * 1000;
  }

  // Try to parse as HTTP-date
  try {
    const date = new Date(retryAfterHeader);
    if (!isNaN(date.getTime())) {
      const delay = date.getTime() - Date.now();
      return Math.max(0, delay);
    }
  } catch {
    // Ignore parse errors
  }

  return 0;
}

/**
 * Retry a function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
  onRetry?: (attempt: number, delay: number, error: Error) => void
): Promise<RetryResult<T>> {
  const startTime = Date.now();
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
    try {
      const data = await fn();
      return {
        success: true,
        data,
        attempts: attempt,
        totalDuration: Date.now() - startTime,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check if it's a 429 (rate limit) error
      const is429 = error instanceof Error && error.message.includes('429');

      if (attempt < config.maxRetries && is429) {
        const delay = calculateBackoffDelay(attempt, config);

        if (onRetry) {
          onRetry(attempt, delay, lastError);
        }

        // Wait before retrying
        await sleep(delay);
      } else if (attempt < config.maxRetries) {
        // Non-429 error, don't retry
        break;
      }
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: config.maxRetries,
    totalDuration: Date.now() - startTime,
  };
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Check if error is a rate limit error
 */
export function isRateLimitError(error: unknown): boolean {
  if (error instanceof Error) {
    return error.message.includes('429') || error.message.includes('rate limit');
  }
  return false;
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof Error) {
    // 429: Too Many Requests
    // 500: Internal Server Error
    // 502: Bad Gateway
    // 503: Service Unavailable
    // 504: Gateway Timeout
    return /429|500|502|503|504/.test(error.message);
  }
  return false;
}
