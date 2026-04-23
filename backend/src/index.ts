import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { validateInternalSecret, errorHandler } from './middleware.js';
import { pdfLoader, initializePDFDocuments } from './utils/pdfLoader.js';
import chatRoutes from './routes/chat.js';
import letterRoutes from './routes/letter.js';
import transcribeRoutes from './routes/transcribe.js';
import telegramRoutes from './routes/telegram.js';

const app = express();

// ── Request logger ──────────────────────────────────────────────────────────
app.use((req, res, next) => {
  console.log('🌍 Incoming:', req.method, req.url);
  next();
});

// ── CORS ────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: config.allowedOrigins,
    credentials: true,
  })
);

// ── Body parsers — MUST come before ALL routes that read req.body ────────────
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ── Health check (no auth required) ─────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
});

// ── Root info ────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: 'Barrister Claude API',
    version: '1.0.0',
    status: 'running',
  });
});

// ── Telegram webhook — mounted at /telegram so router.post('/') matches ──────
app.use('/telegram', telegramRoutes);

// ── API routes (protected with X-Internal-Secret) ───────────────────────────
app.use('/api', validateInternalSecret);
app.use('/api/chat', chatRoutes);
app.use('/api/generate-letter', letterRoutes);
app.use('/api/transcribe', transcribeRoutes);

// ── 404 handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
  });
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────────────────────
const port = config.port;

async function startServer() {
  await initializePDFDocuments();

  app.listen(port, () => {
    console.log(`🏛️  Barrister Claude API running on port ${port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`Allowed origins: ${config.allowedOrigins.join(', ')}`);
    console.log(`Health check: http://localhost:${port}/health`);
    console.log(`Telegram webhook: POST /telegram`);
    console.log(`\n📚 Law documents: ${pdfLoader.getDocumentNames().join(', ') || 'None loaded'}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
