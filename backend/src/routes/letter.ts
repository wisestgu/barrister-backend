import { Router, Request, Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { LetterRequest } from '../types.js';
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
 * POST /api/generate-letter
 * Generates formal legal documents/petitions based on case description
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
 *   "caseDescription": string,
 *   "recipientName": string,
 *   "recipientTitle": string,
 *   "recipientOffice": string,
 *   "language": "en" | "pidgin" | "hausa" | "yoruba",
 *   "letterType": "petition" | "complaint" | "demand" | "appeal",
 *   "caseType": "police" | "landlord" | "workplace" | "efcc" | "general"
 * }
 */
router.post('/', async (req: Request, res: Response) => {
  const requestId = generateRequestId();
  const startTime = Date.now();

  try {
    const {
      caseDescription,
      recipientName,
      recipientTitle,
      recipientOffice,
      language = 'en',
      letterType = 'petition',
      caseType = 'general',
    } = req.body as LetterRequest;

    // Validate required fields
    const errors = [];
    if (!caseDescription || typeof caseDescription !== 'string') {
      errors.push('"caseDescription" is required');
    }
    if (!recipientName || typeof recipientName !== 'string') {
      errors.push('"recipientName" is required');
    }
    if (!recipientTitle || typeof recipientTitle !== 'string') {
      errors.push('"recipientTitle" is required');
    }
    if (!recipientOffice || typeof recipientOffice !== 'string') {
      errors.push('"recipientOffice" is required');
    }

    if (errors.length > 0) {
      res.status(400).json({
        error: `Invalid request: ${errors.join(', ')}`,
        requestId,
      });
      return;
    }

    if (!['en', 'pidgin', 'hausa', 'yoruba'].includes(language)) {
      res.status(400).json({
        error: 'Invalid language. Must be one of: en, pidgin, hausa, yoruba',
        requestId,
      });
      return;
    }

    const validLetterTypes = ['petition', 'complaint', 'demand', 'appeal'];
    if (!validLetterTypes.includes(letterType)) {
      res.status(400).json({
        error: `Invalid letterType. Must be one of: ${validLetterTypes.join(', ')}`,
        requestId,
      });
      return;
    }

    const validCaseTypes = ['police', 'landlord', 'workplace', 'efcc', 'general'];
    if (!validCaseTypes.includes(caseType)) {
      res.status(400).json({
        error: `Invalid caseType. Must be one of: ${validCaseTypes.join(', ')}`,
        requestId,
      });
      return;
    }

    // Check cache first
    const cacheKey = generateCacheKey(
      caseType,
      `${letterType}:${caseDescription}:${recipientName}`,
      `${recipientTitle}:${recipientOffice}`
    );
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
        '/api/generate-letter',
        caseType,
        caseDescription,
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
      caseDescription,
      3000
    );

    const letterTypeDescription = {
      petition:
        'a formal petition addressed to a government official or institution requesting action or relief',
      complaint:
        'a formal complaint letter documenting wrongdoing and requesting investigation',
      demand:
        'a formal demand letter for payment or action with a deadline',
      appeal:
        'a formal appeal letter against a decision or ruling',
    };

    const prompt = `Generate a formal and professional ${letterType} letter based on this case description:

Case Details:
${caseDescription}

Recipient Information:
- Name: ${recipientName}
- Title: ${recipientTitle}
- Office: ${recipientOffice}

The letter should be:
1. Professional and formal
2. Clear about what is being requested or demanded
3. Reference relevant Nigerian laws where applicable
4. Include specific dates, amounts, or details from the case
5. Be structured as a proper formal letter with date, address, salutation, body, and closing
6. Be written in ${language === 'pidgin' ? 'simple Nigerian English' : language} language that is easy to understand

Remember: This is ${letterTypeDescription[letterType as keyof typeof letterTypeDescription]}.

${extracted && extracted.content ? buildContextForModel(extracted) : ''}

Generate the complete letter now:`;

    // Get system prompt
    const systemPrompt = getSystemPrompt(language);

    // Estimate tokens before making request
    const tokenEstimate = estimateRequestTokens(systemPrompt, prompt, 1000);

    if (isTokenLimitExceeded(tokenEstimate, 8000)) {
      const responseTime = Date.now() - startTime;
      res.status(400).json({
        error: `Context too large: ${tokenEstimate.inputTokens} tokens (max: 8000)`,
        requestId,
      });

      // Log error
      const log = createErrorLog(
        requestId,
        '/api/generate-letter',
        caseType,
        caseDescription,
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
              content: prompt,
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

        const log = createRateLimitLog(
          requestId,
          '/api/generate-letter',
          caseType,
          caseDescription,
          60000
        );
        logRequest(log);
      } else {
        res.status(500).json({
          error: errorMsg,
          requestId,
        });

        const log = createErrorLog(
          requestId,
          '/api/generate-letter',
          caseType,
          caseDescription,
          errorMsg,
          responseTime
        );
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
          '/api/generate-letter',
          caseType,
          caseDescription,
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
        const log = createErrorLog(
          requestId,
          '/api/generate-letter',
          caseType,
          caseDescription,
          errorMsg,
          responseTime
        );
        logRequest(log);
      }
    });

    res.on('close', () => {
      hasEnded = true;
    });
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMsg = (error as Error).message || 'Failed to generate letter';

    res.setHeader('Content-Type', 'application/json');
    res.status(500).json({
      error: errorMsg,
      requestId,
    });

    // Log error
    const log = createErrorLog(
      requestId,
      '/api/generate-letter',
      'unknown',
      'unknown',
      errorMsg,
      responseTime
    );
    logRequest(log);
  }
});

export default router;
