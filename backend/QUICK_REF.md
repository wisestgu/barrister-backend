# Quick Reference Guide - Barrister Claude Backend

## 🚀 Getting Started (5 Minutes)

### 1. Install & Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your API keys
```

### 2. Start Server
```bash
npm run dev
```

### 3. Test Endpoints
```bash
# Chat
curl -X POST http://localhost:3001/api/chat \
  -H "X-Internal-Secret: your-secret" \
  -H "Content-Type: application/json" \
  -d '{"message":"What are my rights?","language":"en"}'

# Letter
curl -X POST http://localhost:3001/api/generate-letter \
  -H "X-Internal-Secret: your-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "caseDescription":"I paid 50k and person disappeared",
    "recipientName":"DPO Adebayo",
    "recipientTitle":"DPO",
    "recipientOffice":"Lagos Police Station",
    "language":"pidgin",
    "letterType":"demand"
  }'

# Transcribe
curl -X POST http://localhost:3001/api/transcribe \
  -H "X-Internal-Secret: your-secret" \
  -H "Content-Type: application/json" \
  -d '{"audioBase64":"YOUR_BASE64_AUDIO"}'
```

---

## 📝 API Endpoints

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/health` | GET | Health check | ❌ |
| `/api/chat` | POST | Chat with Claude | ✅ |
| `/api/generate-letter` | POST | Generate legal letter | ✅ |
| `/api/transcribe` | POST | Transcribe audio | ✅ |

---

## 🔑 Environment Variables

```env
CLAUDE_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
INTERNAL_SECRET=your-secret-key
PORT=3001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:5173
```

---

## 💬 Chat Endpoint

**Request:**
```json
{
  "message": "What happens if I'm arrested without warrant?",
  "language": "pidgin",
  "context": "Optional background info"
}
```

**Response:** SSE stream
```
data: {"text":"Okay so dis one..."}
data: {"text":"According to Section 35..."}
data: {"done":true}
```

---

## 📄 Letter Generation

**Request:**
```json
{
  "caseDescription": "Landlord hasn't fixed roof for 3 months",
  "recipientName": "Mr. Okafor",
  "recipientTitle": "Magistrate",
  "recipientOffice": "Magistrate Court, Lagos",
  "language": "en",
  "letterType": "petition"
}
```

**Letter Types:** `petition`, `complaint`, `demand`, `appeal`
**Languages:** `en`, `pidgin`, `hausa`, `yoruba`

---

## 🎤 Transcription

**Request Option 1 - URL:**
```json
{
  "audioUrl": "https://example.com/audio.wav"
}
```

**Request Option 2 - Base64:**
```json
{
  "audioBase64": "UklGRiYAAABXQVZFZm10IBAAAAABAAE..."
}
```

**Response:**
```json
{
  "text": "Transcribed text from audio"
}
```

---

## 🔐 Authentication

All `/api/*` endpoints require header:
```
X-Internal-Secret: your-secret-key
```

Missing or invalid = **401 Unauthorized**

---

## 📂 Project Structure

```
backend/
├── src/
│   ├── index.ts          # Main server
│   ├── config.ts         # Config
│   ├── middleware.ts     # Auth
│   ├── types.ts          # Types
│   ├── laws.ts           # Law context
│   └── routes/
│       ├── chat.ts
│       ├── letter.ts
│       └── transcribe.ts
├── package.json
└── [docs]
```

---

## 🛠️ Common Commands

```bash
# Development
npm run dev              # Start dev server

# Building
npm run build            # Compile TypeScript
npm start                # Run production build

# Code quality
npm run check            # Check TypeScript
npm run format           # Format code

# Testing
npm test                 # Run tests
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Port in use | `PORT=3002 npm run dev` |
| API key error | Check `.env` file, restart server |
| CORS error | Add frontend URL to `ALLOWED_ORIGINS` |
| No transcription | Set `OPENAI_API_KEY` |
| Streaming issues | Check browser supports EventSource |

---

## 📚 Documentation

- **API.md** - Full API documentation
- **SETUP.md** - Setup & deployment
- **FRONTEND_INTEGRATION.md** - Frontend code examples
- **REQUIREMENTS.md** - What was built
- **QUICK_REF.md** - This file

---

## 🎯 What's Included

✅ Nigerian Constitution (Sections 33-40)  
✅ Criminal Code & Police Act  
✅ Tenancy Law  
✅ Employment Law  
✅ Consumer Protection  
✅ Fraud & Defamation  
✅ Marriage & Divorce Laws  
✅ Property Rights  

All cited with **exact section numbers**  
All explained in **plain language**  

---

## 💡 Pro Tips

1. **Test with Chat first** - Simplest endpoint to verify setup
2. **Use Postman** - Great for testing endpoints
3. **Monitor costs** - Set spending limits on API keys
4. **Check logs** - Watch terminal output for errors
5. **Cache responses** - Common questions get same answers
6. **Iterate** - Get user feedback to improve

---

## 🚀 Next Steps

1. ✅ Set up backend (you are here)
2. ⬜ Integrate with frontend
3. ⬜ Test with real users
4. ⬜ Deploy to production
5. ⬜ Monitor & iterate

---

## 📞 Quick Help

```bash
# Check if server is running
curl http://localhost:3001/health

# Check port availability
lsof -i :3001

# View logs in real time
tail -f backend-logs.txt

# Kill existing process
pkill -f "node"
```

---

**Happy coding! 🏛️⚖️**
