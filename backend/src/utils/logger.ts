/**
 * Structured Logger
 * Logs requests and responses in JSON format for monitoring and debugging
 */

export interface RequestLog {
  timestamp: string;
  requestId: string;
  endpoint: string;
  caseType: string;
  userQuery: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  responseTime: number;
  status: 'success' | 'error' | 'cached' | 'rate_limited';
  error?: string;
  cacheHit?: boolean;
  model?: string;
}

let requestCounter = 0;

/**
 * Generate unique request ID
 */
export function generateRequestId(): string {
  const timestamp = Date.now();
  const counter = (++requestCounter).toString().padStart(6, '0');
  return `req_${timestamp}_${counter}`;
}

/**
 * Log API request/response
 */
export function logRequest(logData: RequestLog): void {
  const logEntry = {
    ...logData,
    timestamp: logData.timestamp || new Date().toISOString(),
  };

  // Pretty-print for development
  if (process.env.NODE_ENV !== 'production') {
    console.log('\n📋 REQUEST LOG:');
    console.log(JSON.stringify(logEntry, null, 2));
  } else {
    // Single-line JSON for production logging aggregation
    console.log(JSON.stringify(logEntry));
  }
}

/**
 * Create log entry for successful request
 */
export function createSuccessLog(
  requestId: string,
  endpoint: string,
  caseType: string,
  userQuery: string,
  inputTokens: number,
  outputTokens: number,
  responseTime: number,
  model: string = 'claude-sonnet-4-20250514',
  cacheHit: boolean = false
): RequestLog {
  return {
    requestId,
    endpoint,
    caseType,
    userQuery: userQuery.substring(0, 100), // Truncate for logging
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    responseTime,
    status: cacheHit ? 'cached' : 'success',
    model,
    cacheHit,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Create log entry for error
 */
export function createErrorLog(
  requestId: string,
  endpoint: string,
  caseType: string,
  userQuery: string,
  error: string,
  responseTime: number
): RequestLog {
  return {
    requestId,
    endpoint,
    caseType,
    userQuery: userQuery.substring(0, 100),
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    responseTime,
    status: 'error',
    error,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Create log entry for rate limit
 */
export function createRateLimitLog(
  requestId: string,
  endpoint: string,
  caseType: string,
  userQuery: string,
  retryAfter: number
): RequestLog {
  return {
    requestId,
    endpoint,
    caseType,
    userQuery: userQuery.substring(0, 100),
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    responseTime: 0,
    status: 'rate_limited',
    error: `Rate limited. Retry after ${retryAfter}ms`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Log summary statistics
 */
export function logSummaryStats(
  totalRequests: number,
  successfulRequests: number,
  cachedRequests: number,
  totalTokens: number,
  averageResponseTime: number
): void {
  const stats = {
    timestamp: new Date().toISOString(),
    type: 'summary',
    totalRequests,
    successfulRequests,
    cachedRequests,
    cacheHitRate: ((cachedRequests / totalRequests) * 100).toFixed(2) + '%',
    totalTokensUsed: totalTokens,
    averageResponseTime: averageResponseTime.toFixed(0) + 'ms',
  };

  console.log('\n📊 SUMMARY STATISTICS:');
  console.log(JSON.stringify(stats, null, 2));
}
