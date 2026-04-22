# Barrister Claude Backend

Express.js backend for the Barrister Claude legal advisor application. Provides APIs for AI-powered legal guidance in Nigerian languages.

## Features

- **Chat Streaming**: Real-time AI responses via Server-Sent Events (SSE)
- **Letter Generation**: Auto-generates formal legal letters
- **Voice Transcription**: Converts voice notes to text using Whisper
- **Nigerian Law Integration**: Automatically loads Nigerian law PDFs for accurate references
- **PDF Document Loading**: Extracts and uses content from legal document PDFs
- **Multi-language Support**: Responds in Pidgin, Hausa, Yoruba, and English

## Setup

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in:
- `CLAUDE_API_KEY`: Your Anthropic Claude API key
- `OPENAI_API_KEY`: For Whisper transcription (optional)
- `INTERNAL_SECRET`: Secret header for API validation
- `PORT`: Server port (default: 3001)

## Development

```bash
npm run dev
```

## Building

```bash
npm run build
npm start
```

## Nigerian Law Documents

PDF documents are automatically loaded from `src/laws/` directory:

- **1999 Constitution.pdf** - Nigerian Constitution
- **Labour-Act.pdf** - Nigerian Labour Act  
- **Police-Act-2020.pdf** - Police Act 2020
- **Tenancy-Law-2011.pdf** - Tenancy Law
- **EFCC-ACT, 2004.pdf** - EFCC Act

On server startup, all PDFs are automatically parsed and included in Claude's system prompt. This enables accurate, section-specific legal references.

**Add more documents:** Simply drop PDF files into `src/laws/` and restart the server.

See [src/laws/README.md](src/laws/README.md) for details.

## API Endpoints

### POST /api/chat
Streams legal advice in response to user queries.

### POST /api/generate-letter
Generates formal legal documents/petitions.

### POST /api/transcribe
Converts voice recordings to text transcripts.

All endpoints require `X-Internal-Secret` header.
