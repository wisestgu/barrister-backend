import express from 'express';
import telegramRoutes from './routes/telegram.js';
import cors from 'cors';
import { config } from './config.js';
import { validateInternalSecret, errorHandler } from './middleware.js';
import { pdfLoader, initializePDFDocuments } from './utils/pdfLoader.js';
import chatRoutes from './routes/chat.js';
import letterRoutes from './routes/letter.js';
import transcribeRoutes from './routes/transcribe.js';

const app = express();
app.use((req, res, next) => {
  console.log("🌍 Incoming:", req.method, req.url);
  next();
});
// Telegram webhook (NO auth)
app.use('/', telegramRoutes);
// Middleware
app.use(
  cors({
    origin: config.allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check endpoint (no auth required)
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
});

// ✅ ADD THIS HERE
app.use('/', telegramRoutes);

// API routes with authentication
app.use('/api', validateInternalSecret);
app.use('/api/chat', chatRoutes);
app.use('/api/generate-letter', letterRoutes);
app.use('/api/transcribe', transcribeRoutes);

// Health check at root
app.get('/', (req, res) => {
  res.json({
    name: 'Barrister Claude API',
    version: '1.0.0',
    status: 'running',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
  });
});

// Error handler
app.use(errorHandler);

// Start server
const port = config.port;

async function startServer() {
  // Initialize PDF documents before starting server
  await initializePDFDocuments();
  
  app.listen(port, () => {
    console.log(`🏛️  Barrister Claude API running on port ${port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`Allowed origins: ${config.allowedOrigins.join(', ')}`);
    console.log(`Health check: http://localhost:${port}/health`);
    console.log(`\n📚 Law documents: ${pdfLoader.getDocumentNames().join(', ') || 'None loaded'}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
