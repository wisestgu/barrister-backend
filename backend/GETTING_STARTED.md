# 🚀 Getting Started Checklist - Barrister Claude Backend

## You Now Have a Complete Express.js Backend!

This checklist will guide you through the next steps.

---

## ✅ Phase 1: Local Setup (Right Now)

- [ ] Navigate to backend folder: `cd backend`
- [ ] Install dependencies: `npm install` (includes pdf-parse for Nigerian law PDFs)
- [ ] Copy environment template: `cp .env.example .env`
- [ ] Edit `.env` file and add:
  - [ ] `CLAUDE_API_KEY` from Anthropic (https://console.anthropic.com)
  - [ ] `OPENAI_API_KEY` from OpenAI (https://platform.openai.com/api-keys) - optional
  - [ ] `INTERNAL_SECRET` with a random secure string
  - [ ] `ALLOWED_ORIGINS` with your frontend URL

### Getting API Keys

**Claude API Key:**
1. Go to https://console.anthropic.com
2. Click "API Keys" 
3. Create new API key
4. Set usage limit to avoid surprises
5. Copy and paste into `.env`

**OpenAI API Key** (optional, for voice transcription):
1. Go to https://platform.openai.com/api-keys
2. Create new API key
3. Copy and paste into `.env`

---

## ✅ Phase 2: Start Development Server

- [ ] Run: `npm run dev`
- [ ] You should see:
  ```
  🏛️  Barrister Claude API running on port 3001
  Environment: development
  ```
- [ ] Keep terminal open (or use new terminal)

---

## ✅ Phase 3: Test the Backend

### Option A: Using cURL (Command Line)

Run these in a new terminal to test:

```bash
# 1. Health check (no auth required)
curl http://localhost:3001/health

# 2. Chat endpoint
curl -X POST http://localhost:3001/api/chat \
  -H "X-Internal-Secret: YOUR_INTERNAL_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What are my rights if police arrest me?",
    "language": "pidgin"
  }'

# 3. Letter generation
curl -X POST http://localhost:3001/api/generate-letter \
  -H "X-Internal-Secret: YOUR_INTERNAL_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "caseDescription": "My landlord has not fixed the roof for 3 months",
    "recipientName": "Mr. Adeyemi",
    "recipientTitle": "Chief Magistrate",
    "recipientOffice": "Yaba Magistrate Court",
    "language": "en",
    "letterType": "petition"
  }'
```

### Option B: Using Postman

1. Download Postman (https://www.postman.com/downloads/)
2. Create new request
3. Set method to POST
4. Set URL to `http://localhost:3001/api/chat`
5. Add header: `X-Internal-Secret: YOUR_INTERNAL_SECRET`
6. Set body to JSON and paste the request examples above
7. Send!

### Expected Results

- ✅ Health check returns `{"status":"ok",...}`
- ✅ Chat streams text about Nigerian law
- ✅ Letter streams a formal document
- ✅ Missing auth header returns 401

### 📚 Nigerian Law Documents

When the server starts, it automatically loads Nigerian law PDFs from `src/laws/`:

```
📚 Found 5 PDF documents to load...
✅ Loaded: 1999 Constitution.pdf (123 pages)
✅ Loaded: Labour-Act.pdf (45 pages)
✅ Loaded: Police-Act-2020.pdf (50 pages)
✅ Loaded: Tenancy-Law-2011.pdf (30 pages)
✅ Loaded: EFCC-ACT, 2004.pdf (60 pages)
📚 Loaded 5 documents successfully
```

These documents are automatically included in Claude's system prompt, so it can reference exact sections and articles. You can add more PDF documents to `src/laws/` and they'll be automatically loaded on the next server restart.

---

## ✅ Phase 4: Integrate with Frontend

Now connect your frontend to the backend!

### In Your Frontend Code

1. Copy the code from [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md)
2. Create a new file: `src/utils/barristerApi.ts`
3. Paste the integration code
4. Update `API_BASE_URL` and `INTERNAL_SECRET` variables
5. Import and use in your components:

```typescript
import { streamChat, useBarristerChat } from '@/utils/barristerApi';

// In your component:
const { chat, response, isLoading } = useBarristerChat();

// Use it:
await chat("Police arrested me without warrant", "pidgin");
```

### Environment Setup in Frontend

Create/update `.env` in frontend folder:
```env
VITE_API_URL=http://localhost:3001
VITE_INTERNAL_SECRET=your-secret-key
```

---

## ✅ Phase 5: Test Full Integration

- [ ] Start frontend dev server
- [ ] Open frontend in browser
- [ ] Test chat feature
- [ ] Test letter generation
- [ ] Check that responses stream smoothly
- [ ] Test error handling (try missing auth header)

---

## ✅ Phase 6: Customize (Optional)

### Update Nigerian Law Context

Edit [src/laws.ts](src/laws.ts) to:
- [ ] Add more Nigerian laws
- [ ] Update language instructions
- [ ] Customize tone for each language
- [ ] Add more practical examples

### Customize System Prompt

The system prompt is in `laws.ts`:

```typescript
export function getSystemPrompt(language) {
  // Edit this to customize Claude's behavior
  // Add specific instructions
  // Update law knowledge
}
```

### Add More Languages

1. Add new language to types: `'swahili' | ...`
2. Add language instructions to `LANGUAGE_INSTRUCTIONS`
3. Update validation in routes

---

## ✅ Phase 7: Prepare for Production

### Before Deploying

- [ ] Set strong `INTERNAL_SECRET` (use: `openssl rand -hex 32`)
- [ ] Change `NODE_ENV` to `production`
- [ ] Set specific `ALLOWED_ORIGINS` (not `*`)
- [ ] Build and test: `npm run build && npm start`
- [ ] Check all endpoints work in production build
- [ ] Set API spending limits on Claude and OpenAI

### Deployment Options

**Option 1: Render.com** (Recommended for simplicity)
1. Push code to GitHub
2. Go to https://render.com
3. Create new "Web Service"
4. Connect GitHub repo
5. Set environment variables
6. Deploy!

**Option 2: Railway**
1. Go to https://railway.app
2. Create new project
3. Import GitHub repo
4. Add environment variables
5. Deploy!

**Option 3: Heroku**
```bash
heroku create your-app-name
git push heroku main
heroku config:set CLAUDE_API_KEY=sk-ant-...
```

**Option 4: Docker** (for advanced users)
```bash
docker build -t barrister-claude .
docker run -e CLAUDE_API_KEY=... -p 3001:3001 barrister-claude
```

---

## 📚 Documentation Reference

When you need help, check:

- **Quick answers:** [QUICK_REF.md](QUICK_REF.md)
- **API details:** [API.md](API.md)
- **Setup issues:** [SETUP.md](SETUP.md)
- **Frontend code:** [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md)
- **What was built:** [REQUIREMENTS.md](REQUIREMENTS.md)
- **File listing:** [MANIFEST.md](MANIFEST.md)

---

## 🆘 Troubleshooting Quick Guide

| Problem | Solution |
|---------|----------|
| `Port 3001 already in use` | `PORT=3002 npm run dev` |
| `API key error` | Check `.env` file, verify key format, restart |
| `401 Unauthorized` | Add `X-Internal-Secret` header, match exact secret |
| `CORS error` | Add frontend URL to `ALLOWED_ORIGINS` in `.env` |
| `Streaming not working` | Check browser supports EventSource, try different browser |
| `Transcription not working` | Set `OPENAI_API_KEY`, check OpenAI account balance |
| `TypeScript errors` | Run `npm run check`, fix errors before building |

---

## 💡 Pro Tips

1. **Start Simple** - Test chat endpoint first, add features gradually
2. **Use Postman** - Easier to test than cURL
3. **Watch Costs** - Set spending limits on API keys
4. **Keep Logs** - Monitor what questions users ask
5. **Cache Common Questions** - Save API costs
6. **Test Error Cases** - What if no audio? What if bad input?
7. **Monitor Performance** - Track response times
8. **Get Feedback** - Ask actual Nigerians if language/advice is clear

---

## 📊 What You Have

✅ Production-ready Express.js backend  
✅ Claude AI integration with streaming  
✅ Voice transcription support  
✅ Nigerian law knowledge base  
✅ Multi-language support (Pidgin, Hausa, Yoruba, English)  
✅ Authentication & security  
✅ Type-safe TypeScript  
✅ Complete documentation  

---

## 🎯 Success Criteria

You'll know it's working when:

1. ✅ Server starts without errors
2. ✅ Health check returns 200 OK
3. ✅ Chat endpoint streams text about Nigerian law
4. ✅ Letter endpoint generates formal documents
5. ✅ Transcription endpoint (if OPENAI_API_KEY set) converts audio
6. ✅ Missing auth header returns 401
7. ✅ Frontend can call all endpoints
8. ✅ Responses appear in user's selected language

---

## 🚀 Timeline

- **Phase 1 (Setup):** 5 minutes
- **Phase 2 (Server):** 1 minute
- **Phase 3 (Testing):** 5 minutes
- **Phase 4 (Frontend):** 15-30 minutes
- **Phase 5 (Integration Test):** 10 minutes
- **Phase 6 (Customize):** Optional, varies
- **Phase 7 (Deploy):** 10-30 minutes

**Total: ~45 minutes to fully working system!**

---

## ✨ You're Ready!

Everything is built and documented. Just follow the checklist above.

If you get stuck, all answers are in the documentation files!

---

## 📞 Quick Commands Reference

```bash
# Development
npm install              # Install dependencies
npm run dev             # Start dev server
npm run build           # Build for production
npm start               # Run production build
npm run check           # Check TypeScript

# Testing (cURL)
curl http://localhost:3001/health

# Stop server
Ctrl+C

# Kill process on port 3001
lsof -i :3001
kill -9 <PID>
```

---

**Good luck with Barrister Claude! 🏛️⚖️**

You've built something that will help Nigerians know their legal rights.

That's incredible impact. 🌍
