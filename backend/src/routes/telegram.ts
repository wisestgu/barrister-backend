/**
 * Telegram Bot Webhook Handler
 * Receives messages from Telegram, calls Claude with Nigerian law context,
 * and sends the response back to the user.
 */

import { Router } from 'express';
import axios from 'axios';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { getSystemPrompt } from '../laws.js';
import { pdfLoader } from '../utils/pdfLoader.js';
import { extractContentForCaseType, buildContextForModel } from '../utils/contentExtractor.js';

const router = Router();

const client = new Anthropic({ apiKey: config.claudeApiKey });

// ─── Language detection ────────────────────────────────────────────────────

function detectLanguage(text: string): 'en' | 'pidgin' | 'hausa' | 'yoruba' {
  const lower = text.toLowerCase();

  const hausaWords = ['yan sanda', 'mai gida', 'albashi', 'kotu', 'lauya', 'haƙƙi', 'ina so', 'gida', 'kama', 'tsare', 'oga', 'taimako', 'aiki', 'kuɗi'];
  const yorubaWords = ['ọlọpaa', 'onile', 'ẹtọ', 'agbẹjọrò', 'ẹjọ', 'ijọba', 'ilé', 'owó', 'wahala', 'lọ', 'kí ni'];
  const pidginWords = ['dem', 'wetin', 'oga', 'wahala', 'naija', 'sabi', 'dey', 'abeg', 'chop', 'comot', 'wey', 'nah', 'abi', 'na im', 'no be'];

  const hausaScore = hausaWords.filter(w => lower.includes(w)).length;
  const yorubaScore = yorubaWords.filter(w => lower.includes(w)).length;
  const pidginScore = pidginWords.filter(w => lower.includes(w)).length;

  if (hausaScore > 0) return 'hausa';
  if (yorubaScore > 0) return 'yoruba';
  if (pidginScore >= 2) return 'pidgin';
  return 'en';
}

// ─── Case type detection ───────────────────────────────────────────────────

function detectCaseType(text: string): 'police' | 'landlord' | 'workplace' | 'efcc' | 'general' {
  const lower = text.toLowerCase();

  const policeWords = ['police', 'arrest', 'detention', 'dpo', 'station', 'bail', 'officer', 'soldier', 'soja', 'yan sanda', 'ọlọpaa', 'ndị uwe ojii', 'jele', 'kama', 'lock up'];
  const landlordWords = ['landlord', 'rent', 'evict', 'house', 'tenancy', 'quit notice', 'property', 'onile', 'mai gida', 'eze ụlọ', 'accommodation', 'apartment', 'flat'];
  const workplaceWords = ['salary', 'boss', 'work', 'fired', 'sack', 'employer', 'wages', 'job', 'oga', 'albashi', 'ụgwọ ọrụ', 'dismiss', 'termination', 'leave', 'overtime'];
  const efccWords = ['efcc', 'fraud', 'scam', '419', 'money laundering', 'bribe', 'corruption', 'ponzi', 'stolen', 'financial crime', 'ghọgburu', 'internet fraud'];

  if (policeWords.some(w => lower.includes(w))) return 'police';
  if (landlordWords.some(w => lower.includes(w))) return 'landlord';
  if (workplaceWords.some(w => lower.includes(w))) return 'workplace';
  if (efccWords.some(w => lower.includes(w))) return 'efcc';
  return 'general';
}

// ─── Send a message to Telegram ───────────────────────────────────────────

async function sendMessage(chatId: number, text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error('❌ TELEGRAM_BOT_TOKEN is not set');
    return;
  }

  // Telegram has a 4096 char limit per message — split if needed
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    chunks.push(remaining.slice(0, 4000));
    remaining = remaining.slice(4000);
  }

  for (const chunk of chunks) {
    await axios.post(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        chat_id: chatId,
        text: chunk,
        parse_mode: 'Markdown',
      }
    ).catch(async () => {
      // If Markdown fails (e.g. unclosed bold), retry as plain text
      await axios.post(
        `https://api.telegram.org/bot${token}/sendMessage`,
        { chat_id: chatId, text: chunk }
      );
    });
  }
}

// ─── Send typing indicator ─────────────────────────────────────────────────

async function sendTyping(chatId: number): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await axios.post(`https://api.telegram.org/bot${token}/sendChatAction`, {
    chat_id: chatId,
    action: 'typing',
  }).catch(() => {}); // Non-critical, ignore errors
}

// ─── Main webhook endpoint ─────────────────────────────────────────────────

router.post('/telegram', async (req, res) => {
  // Always respond 200 immediately — Telegram will retry if we don't
  res.sendStatus(200);

  try {
    const update = req.body;
    console.log('📩 Telegram update received:', JSON.stringify(update).slice(0, 200));

    const message = update?.message;
    if (!message || !message.text) return; // Ignore non-text messages (photos, etc.)

    const chatId: number = message.chat.id;
    const userText: string = message.text.trim();
    const firstName: string = message.from?.first_name || 'friend';

    // ── Handle commands ──────────────────────────────────────────────────
    if (userText === '/start') {
      await sendMessage(chatId,
        `⚖️ *Welcome to Barrister Claude!*\n\n` +
        `I am your free Nigerian legal advisor. Tell me your legal problem in any language:\n` +
        `🇳🇬 Pidgin | English | Hausa | Yoruba | Igbo\n\n` +
        `*Examples:*\n` +
        `• "Police arrested my brother and they won't release him"\n` +
        `• "My landlord wants to throw me out without notice"\n` +
        `• "My boss hasn't paid my salary for 3 months"\n` +
        `• "Police hold me for road, dem dey ask for money"\n\n` +
        `Just tell me your problem and I'll explain your rights and what to do. 👇`
      );
      return;
    }

    if (userText === '/help') {
      await sendMessage(chatId,
        `*Barrister Claude — Help*\n\n` +
        `I can help you with:\n\n` +
        `🚓 *Police issues* — arrest, detention, bail, rights at station\n` +
        `🏠 *Landlord problems* — eviction, rent, quit notice\n` +
        `💼 *Workplace issues* — unpaid salary, wrongful dismissal\n` +
        `💻 *Fraud & scams* — online fraud, EFCC matters\n` +
        `📜 *General rights* — your constitutional rights as a Nigerian\n\n` +
        `Type /start to begin.`
      );
      return;
    }

    // ── Show typing indicator ────────────────────────────────────────────
    await sendTyping(chatId);

    // ── Detect language and case type ────────────────────────────────────
    const language = detectLanguage(userText);
    const caseType = detectCaseType(userText);

    console.log(`👤 ${firstName} | lang: ${language} | case: ${caseType} | msg: "${userText.slice(0, 60)}"`);

    // ── Load relevant PDF context ────────────────────────────────────────
    const documents = pdfLoader.getAllDocumentsAsMap();
    const extracted = extractContentForCaseType(documents, caseType, userText, 3000);
    const legalContext = buildContextForModel(extracted);

    // ── Build full message with legal context ────────────────────────────
    const fullUserMessage = userText + legalContext;

    // ── Get system prompt (same as web app) ─────────────────────────────
    const systemPrompt = getSystemPrompt(language);

    // ── Call Claude (non-streaming for Telegram) ─────────────────────────
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: systemPrompt,
      messages: [
        { role: 'user', content: fullUserMessage }
      ],
    });

    const replyText = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as { type: 'text'; text: string }).text)
      .join('\n');

    if (!replyText) {
      await sendMessage(chatId, 'Sorry, I could not generate a response. Please try again.');
      return;
    }

    // ── Send the response ────────────────────────────────────────────────
    await sendMessage(chatId, replyText);
    console.log(`✅ Reply sent to ${firstName} (${chatId})`);

  } catch (error) {
    const err = error as Error;
    console.error('❌ Telegram handler error:', err.message);
    // Don't try to send error message — we already sent 200, no recovery needed
  }
});

export default router;
