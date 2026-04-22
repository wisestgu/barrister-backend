# Barrister Claude Backend - Setup & Deployment Guide

## Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Setup

Create a `.env` file in the `backend` directory:

```bash
cp .env.example .env
```

Then edit `.env` and fill in:

```env
PORT=3001
NODE_ENV=development
CLAUDE_API_KEY=sk-ant-your-api-key-here
OPENAI_API_KEY=sk-your-openai-key-here
INTERNAL_SECRET=your-super-secret-key-change-this
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Getting API Keys:

1. **Claude API Key**
   - Go to https://console.anthropic.com
   - Create an account and get your API key
   - Set usage limits to protect costs

2. **OpenAI API Key** (for voice transcription - optional)
   - Go to https://platform.openai.com/api-keys
   - Create a new API key
   - Only needed if using transcription feature

3. **Internal Secret**
   - Generate a random secure string for local development
   - Use `openssl rand -hex 32` or similar
   - Change in production!

### 3. Start Development Server

```bash
npm run dev
```

You should see:
```
🏛️  Barrister Claude API running on port 3001
Environment: development
Allowed origins: http://localhost:5173,http://localhost:3000
Health check: http://localhost:3001/health
```

### 4. Test the API

```bash
# Health check (no auth required)
curl http://localhost:3001/health

# Chat endpoint
curl -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Internal-Secret: your-internal-secret-key" \
  -d '{
    "message": "What are my rights if police arrest me?",
    "language": "en"
  }'
```

---

## Project Structure

```
backend/
├── src/
│   ├── index.ts              # Main Express server
│   ├── config.ts             # Configuration & environment
│   ├── middleware.ts         # Auth & error handling
│   ├── types.ts              # TypeScript types
│   ├── laws.ts               # Nigerian law context
│   └── routes/
│       ├── chat.ts           # Chat/advice endpoint
│       ├── letter.ts         # Letter generation endpoint
│       └── transcribe.ts     # Voice transcription endpoint
├── package.json
├── tsconfig.json
├── API.md                    # API documentation
├── FRONTEND_INTEGRATION.md   # Frontend integration guide
└── SETUP.md                  # This file
```

---

## Features

### ✅ Chat Endpoint (`POST /api/chat`)
- Real-time SSE streaming
- Multi-language support (Pidgin, Hausa, Yoruba, English)
- Contextual Nigerian law knowledge
- Streaming text output

### ✅ Letter Generation (`POST /api/generate-letter`)
- Auto-generates formal legal documents
- Supports 4 letter types (petition, complaint, demand, appeal)
- Multi-language output
- Streams formatted letter

### ✅ Voice Transcription (`POST /api/transcribe`)
- Converts voice notes to text
- Uses OpenAI Whisper API
- Supports base64 or URL input
- Optional feature (requires OPENAI_API_KEY)

---

## Building for Production

### Build

```bash
npm run build
```

This creates optimized code in the `dist/` folder.

### Run Production Build

```bash
npm start
```

### Docker Deployment (Optional)

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN npm install

COPY src ./src
COPY tsconfig.json ./

RUN npm run build

ENV NODE_ENV=production
EXPOSE 3001

CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t barrister-claude .
docker run -p 3001:3001 \
  -e CLAUDE_API_KEY=sk-ant-... \
  -e INTERNAL_SECRET=your-secret \
  -e PORT=3001 \
  barrister-claude
```

---

## Integration with Frontend

The frontend (in `frontend/client`) should import from `FRONTEND_INTEGRATION.md`:

```typescript
import { streamChat, generateLetter, transcribeAudio } from '../../backend/FRONTEND_INTEGRATION.md';

// Use in your components
const { chat, response, isLoading } = useBarristerChat();
await chat("What are my tenant rights?", "pidgin");
```

Set the API base URL in your frontend `.env`:

```env
VITE_API_URL=http://localhost:3001
```

---

## Nigerian Law Documents

The system prompt includes comprehensive coverage of:

- **Nigerian Constitution 1999** - Fundamental Rights (Sections 33-40)
- **Criminal Law** - Police Act, arrest rights, detention limits
- **Tenancy Law** - Landlord-tenant rights, eviction procedures
- **Consumer Protection** - Consumer Protection Act
- **Employment Law** - Labour rights, safety, contracts
- **Marriage & Divorce** - Matrimonial Causes Act
- **Property & Land** - Land Use Act
- **Fraud & Scams** - EFCC reporting
- **Defamation** - Libel and reputation laws

All responses include **exact section numbers** and are explained in **plain language** that ordinary Nigerians understand.

---

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 3001
lsof -i :3001

# Kill it (macOS/Linux)
kill -9 <PID>

# Or use different port
PORT=3002 npm run dev
```

### CORS Issues
- Check `ALLOWED_ORIGINS` in `.env`
- Make sure frontend URL is included
- Restart server after changing

### Transcription Not Working
- Verify `OPENAI_API_KEY` is set
- Check OpenAI account has quota
- Test with simple audio first

### Claude API Errors
- Verify `CLAUDE_API_KEY` is correct
- Check API key hasn't expired
- Verify account has usage quota
- Check rate limits

### TypeScript Errors
```bash
npm run check  # Check for TypeScript errors
npm run build  # Build and show errors
```

---

## Cost Considerations

1. **Claude API**
   - Input: $3 per 1M tokens (0.003 per 1K)
   - Output: $15 per 1M tokens (0.015 per 1K)
   - Set spending limits in Anthropic dashboard

2. **OpenAI Whisper**
   - $0.02 per minute of audio
   - Only if transcription used

**Tip:** Test with free tier first, set usage alerts, monitor costs.

---

## Security Notes

1. **X-Internal-Secret**
   - Change this in production
   - Use environment variables
   - Don't commit to git
   - Rotate periodically

2. **API Keys**
   - Never commit `.env` to git
   - Use `.gitignore` (already included)
   - Rotate keys regularly
   - Set spending limits

3. **CORS**
   - Only allow trusted origins
   - Update for production domains

4. **Rate Limiting** (Optional Addition)
   - Add rate limiting middleware for production
   - Prevent abuse
   - Monitor API usage

---

## Next Steps

1. ✅ Complete frontend integration (see `FRONTEND_INTEGRATION.md`)
2. ✅ Test all endpoints with sample queries
3. ✅ Set up proper error handling in frontend
4. ✅ Add loading states and UI feedback
5. ✅ Deploy to production (Render, Railway, etc.)
6. ✅ Monitor API costs and usage
7. ✅ Gather user feedback and iterate

---

## Support Resources

- **Anthropic Claude Docs**: https://docs.anthropic.com
- **Express.js Docs**: https://expressjs.com
- **OpenAI API Docs**: https://platform.openai.com/docs
- **Nigerian Legal Resources**: https://lawnigeria.com

---

## Tips for Success 🚀

1. **Start Simple** - Test chat endpoint first, add other features after
2. **Test Locally** - Use Postman or cURL before integrating with frontend
3. **Monitor Costs** - Set up API key alerts on Anthropic/OpenAI
4. **Cache Responses** - Consider caching common legal questions
5. **User Testing** - Get feedback from actual Nigerians
6. **Gather Logs** - Track what questions users ask to improve responses
7. **Iterate** - Update law context based on feedback

Good luck with Barrister Claude! 🏛️⚖️
