/**
 * Token Counter
 * Estimates token count from text using a simple heuristic
 * Claude typically uses ~1 token per 4 characters (rough estimate)
 */

const TOKENS_PER_CHAR = 0.25; // Conservative estimate: 1 token per 4 chars
const TOKENS_PER_WORD = 1.3; // Average word is ~5 chars = ~1.3 tokens

export interface TokenEstimate {
  inputTokens: number;
  estimatedOutputTokens: number;
  totalEstimated: number;
}

/**
 * Estimate tokens in text using multiple heuristics
 */
export function estimateTokens(text: string): number {
  if (!text || text.length === 0) return 0;

  // Method 1: Character-based estimate
  const charEstimate = Math.ceil(text.length * TOKENS_PER_CHAR);

  // Method 2: Word-based estimate
  const words = text.trim().split(/\s+/).length;
  const wordEstimate = Math.ceil(words * TOKENS_PER_WORD);

  // Use the higher estimate for safety
  return Math.max(charEstimate, wordEstimate);
}

/**
 * Estimate total tokens for a request
 */
export function estimateRequestTokens(
  systemPrompt: string,
  userMessage: string,
  maxOutputTokens: number = 1000
): TokenEstimate {
  const systemTokens = estimateTokens(systemPrompt);
  const userTokens = estimateTokens(userMessage);
  const inputTokens = systemTokens + userTokens;

  return {
    inputTokens,
    estimatedOutputTokens: maxOutputTokens,
    totalEstimated: inputTokens + maxOutputTokens,
  };
}

/**
 * Check if token count exceeds limit
 */
export function isTokenLimitExceeded(
  estimate: TokenEstimate,
  maxInputTokens: number = 8000
): boolean {
  return estimate.inputTokens > maxInputTokens;
}

/**
 * Get token limit info for display
 */
export function getTokenLimitInfo(
  estimate: TokenEstimate,
  maxInputTokens: number = 8000
): { exceeded: boolean; remaining: number; message: string } {
  const exceeded = estimate.inputTokens > maxInputTokens;
  const remaining = Math.max(0, maxInputTokens - estimate.inputTokens);

  return {
    exceeded,
    remaining,
    message: exceeded
      ? `Context too large: ${estimate.inputTokens} tokens (max: ${maxInputTokens})`
      : `Tokens within limit: ${estimate.inputTokens}/${maxInputTokens}`,
  };
}
