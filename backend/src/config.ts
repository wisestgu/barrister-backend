import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001'),
  nodeEnv: process.env.NODE_ENV || 'development',
  claudeApiKey: process.env.CLAUDE_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  internalSecret: process.env.INTERNAL_SECRET || '',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(','),
};

if (!config.claudeApiKey) {
  throw new Error('CLAUDE_API_KEY environment variable is required');
}

if (!config.internalSecret) {
  throw new Error('INTERNAL_SECRET environment variable is required');
}
