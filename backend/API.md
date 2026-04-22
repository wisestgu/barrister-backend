# API Documentation - Barrister Claude Backend

## Base URL
```
http://localhost:3001
```

## Authentication
All endpoints (except `/health` and root `/`) require the `X-Internal-Secret` header:
```
X-Internal-Secret: your_internal_secret_here
```

---

## Endpoints

### 1. Health Check (No Auth Required)
**GET** `/health`

Returns the health status of the API.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "environment": "development"
}
```

---

### 2. Chat Endpoint - Stream Legal Advice
**POST** `/api/chat`

Streams real-time legal advice in response to user questions.

**Headers:**
```
X-Internal-Secret: your_internal_secret_here
Content-Type: application/json
```

**Request Body:**
```json
{
  "message": "Police arrested me without showing warrant, what should I do?",
  "language": "pidgin",
  "context": "I was arrested on January 10, 2024 at home"
}
```

**Parameters:**
- `message` (required, string): The user's legal question
- `language` (required, string): Response language - `en`, `pidgin`, `hausa`, or `yoruba`
- `context` (optional, string): Additional context about the situation

**Response (Server-Sent Events):**
```
data: {"text":"Okay so dis one na serious matter..."}

data: {"text":"Dem no get right to arrest you..."}

data: {"done":true}
```

**Example Usage (JavaScript):**
```javascript
const eventSource = new EventSource('/api/chat', {
  method: 'POST',
  headers: {
    'X-Internal-Secret': 'your_secret',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    message: 'Police arrested me, what are my rights?',
    language: 'pidgin'
  })
});

eventSource.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  if (data.done) {
    eventSource.close();
  } else {
    console.log(data.text);
  }
});
```

---

### 3. Generate Legal Letter
**POST** `/api/generate-letter`

Streams a formally generated legal document (petition, complaint, demand, or appeal letter).

**Headers:**
```
X-Internal-Secret: your_internal_secret_here
Content-Type: application/json
```

**Request Body:**
```json
{
  "caseDescription": "My landlord has refused to fix the roof for 3 months despite complaints. The rain is leaking into my bedroom and I paid 5 months rent in advance.",
  "recipientName": "Hon. Justice Okafor",
  "recipientTitle": "Magistrate",
  "recipientOffice": "Shomolu Magistrate Court, Lagos",
  "language": "en",
  "letterType": "petition"
}
```

**Parameters:**
- `caseDescription` (required, string): Detailed description of the case/issue
- `recipientName` (required, string): Name of person receiving the letter
- `recipientTitle` (required, string): Title of recipient (e.g., "Chief Magistrate", "DPO")
- `recipientOffice` (required, string): Office/Location of recipient
- `language` (required, string): Letter language - `en`, `pidgin`, `hausa`, or `yoruba`
- `letterType` (required, string): Type of letter - `petition`, `complaint`, `demand`, or `appeal`

**Response (Server-Sent Events):**
```
data: {"text":"[Date]"}

data: {"text":"\nDear Hon. Justice Okafor,"}

data: {"text":"\nRE: PETITION FOR LANDLORD'S NEGLIGENCE..."}

data: {"done":true}
```

**Letter Types:**
- `petition`: Formal request to government official for action/relief
- `complaint`: Documentation of wrongdoing requesting investigation
- `demand`: Request for payment/action with deadline
- `appeal`: Challenge to a decision or ruling

---

### 4. Transcribe Voice Note
**POST** `/api/transcribe`

Converts audio files to text using OpenAI Whisper.

**Note:** Requires `OPENAI_API_KEY` environment variable to be set.

**Headers:**
```
X-Internal-Secret: your_internal_secret_here
Content-Type: application/json
```

**Request Body (Option 1 - Audio URL):**
```json
{
  "audioUrl": "https://example.com/voice-note.wav"
}
```

**Request Body (Option 2 - Base64 Audio):**
```json
{
  "audioBase64": "UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8A..."
}
```

**Parameters:**
- `audioUrl` (string): URL to audio file
- `audioBase64` (string): Base64 encoded audio data
- **Must provide ONE of the above**

**Response:**
```json
{
  "text": "Police arrested me without showing any warrant. What are my rights?"
}
```

---

## Response Formats

### Success Response (Non-Streaming)
```json
{
  "text": "transcribed text here"
}
```

### Streaming Response (Chat & Letter)
Uses Server-Sent Events (SSE):
```
data: {"text":"streamed content..."}
data: {"done":true}
```

### Error Response
```json
{
  "error": "Error message description",
  "code": "ERROR_CODE"
}
```

**Common Error Codes:**
- `INVALID_SECRET`: Missing or incorrect X-Internal-Secret header
- `INVALID_LANGUAGE`: Language not supported
- `INVALID_REQUEST`: Missing required fields
- `INTERNAL_ERROR`: Server error

---

## Complete Example - Chat Request

**cURL:**
```bash
curl -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Internal-Secret: your_secret_here" \
  -d '{
    "message": "A police officer asked me to go with them without explaining why. What should I do?",
    "language": "pidgin"
  }'
```

**Response Stream:**
```
data: {"text":"Okay so da one na correct question..."}
data: {"text":"According to Section 35 of the Nigerian Constitution..."}
data: {"text":"Dem no get right to arrest you without probable cause..."}
data: {"done":true}
```

---

## Complete Example - Generate Letter Request

**cURL:**
```bash
curl -X POST http://localhost:3001/api/generate-letter \
  -H "Content-Type: application/json" \
  -H "X-Internal-Secret: your_secret_here" \
  -d '{
    "caseDescription": "I paid 50,000 naira to a man to help me get a job. He took the money and disappeared. Its been 2 months and I cannot reach him.",
    "recipientName": "Mr. Kunle Adebayo",
    "recipientTitle": "Chief Magistrate",
    "recipientOffice": "Ikeja Magistrate Court, Lagos State",
    "language": "pidgin",
    "letterType": "demand"
  }'
```

---

## Implementation Tips

1. **For Chat**: Use EventSource API or fetch with manual streaming for real-time responses
2. **For Letters**: Stream to UI as text arrives for smooth user experience
3. **For Transcription**: Convert audio to base64 if uploading from browser
4. **Error Handling**: Always check response status and error field
5. **Language Selection**: Match user's preferred language for better understanding

---

## Environment Variables

```env
PORT=3001
NODE_ENV=development
CLAUDE_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
INTERNAL_SECRET=your_secure_secret_key
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```
