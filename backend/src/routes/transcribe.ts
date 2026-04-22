import { Router, Request, Response } from 'express';
import OpenAI from 'openai';
import { config } from '../config.js';
import { TranscribeRequest, TranscribeResponse } from '../types.js';
import { Buffer } from 'buffer';

const router = Router();

// Initialize OpenAI client only if API key is provided
const openai = config.openaiApiKey
  ? new OpenAI({
      apiKey: config.openaiApiKey,
    })
  : null;

/**
 * POST /api/transcribe
 * Converts voice recordings to text transcripts using Whisper
 *
 * Request body (one of):
 * {
 *   "audioUrl": string  // URL to audio file
 * }
 * OR
 * {
 *   "audioBase64": string  // Base64 encoded audio
 * }
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    if (!openai) {
      res.status(503).json({
        error: 'Transcription service is not available. OPENAI_API_KEY is not configured.',
      });
      return;
    }

    const { audioUrl, audioBase64 } = req.body as TranscribeRequest;

    if (!audioUrl && !audioBase64) {
      res.status(400).json({
        error: 'Invalid request: provide either "audioUrl" or "audioBase64"',
      });
      return;
    }

    let audioBuffer: Buffer;
    let filename = 'audio.wav';

    if (audioBase64) {
      // Decode base64 to buffer
      audioBuffer = Buffer.from(audioBase64, 'base64');
      filename = 'audio.wav';
    } else if (audioUrl) {
      // Download audio from URL
      try {
        const response = await fetch(audioUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch audio: ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        audioBuffer = Buffer.from(arrayBuffer);
      } catch (error) {
        throw new Error(`Failed to download audio from URL: ${(error as Error).message}`);
      }
    } else {
      throw new Error('No audio source provided');
    }

    // Convert buffer to File-like object for OpenAI
    const file = new File([audioBuffer], filename, {
      type: 'audio/wav',
    });

    // Call Whisper API
    const transcription = await openai.audio.transcriptions.create({
      file: file as any,
      model: 'whisper-1',
      language: 'yo', // Yoruba - adjust as needed or make dynamic
    });

    const response: TranscribeResponse = {
      text: transcription.text,
    };

    res.json(response);
  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({
      error: (error as Error).message || 'Failed to transcribe audio',
    });
  }
});

export default router;
