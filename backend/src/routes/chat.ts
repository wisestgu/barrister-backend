import { Router, Request, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { ChatRequest } from '../types.js';
import { getSystemPrompt } from '../laws.js';
import { pdfLoader } from '../utils/pdfLoader.js';
import {
  extractContentForCaseType,
  buildContextForModel,
} from '../utils/contentExtractor.js';
import { estimateRequestTokens, isTokenLimitExceeded } from '../utils/tokenCounter.js';
import { generateRequestId, logRequest, createSuccessLog, createErrorLog, createRateLimitLog } from '../utils/logger.js';
import { generateCacheKey, responseCache } from '../utils/cacheManager.js';
import { retryWithBackoff } from '../utils/retryHandler.js';

const router = Router();
const client = new Anthropic({
  apiKey: config.claudeApiKey,
});

/**
 * POST /api/chat
 * Streams legal advice in response to user queries
 * 
 * Features:
 * - Token estimation and validation
 * - Response caching with TTL
 * - Automatic retry on rate limit (429)
 * - Structured request logging
 * - Context size guards
 *
 * Request body:
 * {
 *   "message": string,
 *   "language": "en" | "pidgin" | "hausa" | "yoruba",
 *   "context"?: string,
 *   "caseType": "police" | "landlord" | "workplace" | "efcc" | "general"
 * }
 */
router.post('/', async (req: Request, res: Response) => {
  const requestId = generateRequestId();
  const startTime = Date.now();

  try {
    const { message, language = 'en', context = '', caseType = 'general' } =
      req.body as ChatRequest;

    // Validate input
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({
        error: 'Invalid request: "message" field is required and must be a non-empty string',
      });
      return;
    }

    if (!['en', 'pidgin', 'hausa', 'yoruba'].includes(language)) {
      res.status(400).json({
        error: 'Invalid language. Must be one of: en, pidgin, hausa, yoruba',
      });
      return;
    }

    const validCaseTypes = ['police', 'landlord', 'workplace', 'efcc', 'general'];
    if (!validCaseTypes.includes(caseType)) {
      res.status(400).json({
        error: `Invalid caseType. Must be one of: ${validCaseTypes.join(', ')}`,
      });
      return;
    }

    // Check cache first
    const cacheKey = generateCacheKey(caseType, message, context);
    const cachedResponse = responseCache.get(cacheKey);

    if (cachedResponse) {
      // Return cached response
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', config.allowedOrigins[0]);
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('X-Request-ID', requestId);

      // Stream cached response
      res.write(`data: ${JSON.stringify({ text: cachedResponse })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();

      // Log cache hit
      const responseTime = Date.now() - startTime;
      const log = createSuccessLog(
        requestId,
        '/api/chat',
        caseType,
        message,
        0,
        0,
        responseTime,
        'claude-sonnet-4-20250514',
        true // cacheHit
      );
      logRequest(log);

      return;
    }

    // Extract relevant content based on case type
    const documents = pdfLoader.getAllDocumentsAsMap();
    const extracted = extractContentForCaseType(
      documents,
      caseType,
      message,
      3000
    );

    // Build user message with relevant context
    let userMessage = message;
    if (context) {
      userMessage = `${context}\n\nUser question: ${message}`;
    }

    if (extracted && extracted.content) {
      userMessage += buildContextForModel(extracted);
    }

    // Get system prompt
    const systemPrompt = getSystemPrompt(language);

    // Estimate tokens before making request
    const tokenEstimate = estimateRequestTokens(systemPrompt, userMessage, 1000);

    if (isTokenLimitExceeded(tokenEstimate, 8000)) {
      const responseTime = Date.now() - startTime;
      res.status(400).json({
        error: `Context too large: ${tokenEstimate.inputTokens} tokens (max: 8000)`,
        requestId,
      });

      // Log error
      const log = createErrorLog(
        requestId,
        '/api/chat',
        caseType,
        message,
        'Context too large',
        responseTime
      );
      logRequest(log);

      return;
    }

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', config.allowedOrigins[0]);
    res.setHeader('X-Request-ID', requestId);
    res.setHeader('X-Input-Tokens', tokenEstimate.inputTokens.toString());

    let fullResponse = '';
    let outputTokens = 0;
    let hasEnded = false;

    // Attempt to create stream with retry logic for rate limits
    const result = await retryWithBackoff(
      async () => {
        return client.messages.stream({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000, // Enforce max output tokens
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: userMessage,
            },
          ],
        });
      },
      { maxRetries: 2, initialDelayMs: 1000, maxDelayMs: 60000, backoffMultiplier: 2 },
      (attempt, delay) => {
        console.log(
          `⚠️  Rate limited. Attempt ${attempt}: Retrying after ${delay}ms...`
        );
      }
    );

    if (!result.success) {
      const responseTime = Date.now() - startTime;
      const errorMsg = result.error?.message || 'Failed to create stream';

      // Check if it's rate limit error
      if (errorMsg.includes('429')) {
        res.status(429).json({
          error: 'Too many requests. Please retry after a moment.',
          requestId,
        });

        const log = createRateLimitLog(requestId, '/api/chat', caseType, message, 60000);
        logRequest(log);
      } else {
        res.status(500).json({
          error: errorMsg,
          requestId,
        });

        const log = createErrorLog(requestId, '/api/chat', caseType, message, errorMsg, responseTime);
        logRequest(log);
      }

      return;
    }

    const stream = result.data!;

    // Stream response and collect text
    stream.on('text', (text) => {
      if (!hasEnded && !res.writableEnded) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    });

    stream.on('end', () => {
      if (!hasEnded && !res.writableEnded) {
        hasEnded = true;

        // Estimate output tokens
        outputTokens = Math.ceil(fullResponse.length * 0.25);

        // Cache the response
        responseCache.set(cacheKey, fullResponse, 10 * 60 * 1000); // 10-minute TTL

        // Send completion
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();

        // Log success
        const responseTime = Date.now() - startTime;
        const log = createSuccessLog(
          requestId,
          '/api/chat',
          caseType,
          message,
          tokenEstimate.inputTokens,
          outputTokens,
          responseTime,
          'claude-sonnet-4-20250514',
          false
        );
        logRequest(log);
      }
    });

    stream.on('error', (error) => {
      if (!hasEnded && !res.writableEnded) {
        hasEnded = true;
        const errorMsg = (error as Error).message;

        res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
        res.end();

        // Log error
        const responseTime = Date.now() - startTime;
        const log = createErrorLog(requestId, '/api/chat', caseType, message, errorMsg, responseTime);
        logRequest(log);
      }
    });

    res.on('close', () => {
      hasEnded = true;
    });
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMsg = (error as Error).message || 'Failed to process chat request';

    res.setHeader('Content-Type', 'application/json');
    res.status(500).json({
      error: errorMsg,
      requestId,
    });

    // Log error
    const log = createErrorLog(requestId, '/api/chat', 'unknown', 'unknown', errorMsg, responseTime);
    logRequest(log);
  }
});

export default router;
