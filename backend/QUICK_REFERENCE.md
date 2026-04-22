# Quick Reference: Enhanced API Usage

## Chat Endpoint with Full Features

### Request
```bash
curl -X POST http://localhost:3001/api/chat \
  -H "X-Internal-Secret: your-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "I was arrested without a warrant. What are my rights?",
    "caseType": "police",
    "language": "en"
  }'
```

### Response Headers
```
X-Request-ID: req_1713612645123_000001
X-Input-Tokens: 2450
X-Cache: MISS
Content-Type: text/event-stream
```

### Success Stream (First Call)
```
data: {"text":"According to"}
data: {"text":" Nigerian law,"}
data: {"text":" if you are"}
...
data: {"done":true}
```

### Cached Response (Second Call with Same Query)
```
X-Cache: HIT
(response serves instantly from cache)
```

### Error: Context Too Large
```json
{
  "error": "Context too large: 9200 tokens (max: 8000)",
  "requestId": "req_1713612645123_000001"
}
```

### Error: Rate Limited (Auto-Retried)
```json
{
  "error": "Too many requests. Please retry after a moment.",
  "requestId": "req_1713612645123_000001"
}
```

---

## Letter Generation with All Features

### Request
```bash
curl -X POST http://localhost:3001/api/generate-letter \
  -H "X-Internal-Secret: your-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "caseDescription": "My landlord refuses to return my security deposit",
    "recipientName": "Housing Authority",
    "recipientTitle": "Director",
    "recipientOffice": "Lagos State Housing Bureau",
    "caseType": "landlord",
    "letterType": "demand",
    "language": "en"
  }'
```

### Success Response
```
X-Request-ID: req_1713612645123_000002
X-Input-Tokens: 3200
X-Cache: MISS

data: {"text":"[DATE]"}
data: {"text":"\n\n[ADDRESS]"}
...
data: {"done":true}
```

---

## Token Estimation Examples

### Small Query (Well within limit)
```
Message: "What's my right to bail?"
System Prompt: ~1500 tokens
Message: ~50 tokens
Total: ~1550 tokens ✅ SAFE
```

### Medium Query
```
Message: "Detailed explanation of my arrest without warrant..."
System Prompt: ~1500 tokens
Message: ~800 tokens
Context: ~2000 tokens (extracted from Police Act)
Total: ~4300 tokens ✅ SAFE
```

### Large Query (Rejected)
```
Message: Very long detailed case description...
System Prompt: ~1500 tokens
Message: ~4000 tokens
Context: ~4500 tokens
Total: ~10000 tokens ❌ REJECTED ("Context too large")
```

---

## Caching Behavior

### Same User, Same Query (Cache Hit)
```
Request 1: "Am I allowed to record police?"
  → Cache MISS → API call → 1250ms → Logged as "success"
  → Cached with key: hash("police:am i allowed:...")
  → Response: "According to Nigerian law..."

Request 2: "Am I allowed to record police?" (immediately after)
  → Cache HIT → No API call → 5ms → Logged as "cached"
  → Returns exact same response
```

### Different Query (Cache Miss)
```
Request 1: "Am I allowed to record police?"
  → Cache MISS → API call

Request 2: "Can I film during arrest?"
  → Cache MISS (different query hash)
  → API call again
```

### Cache Expiration (After 10 minutes)
```
Request 1: 10:00 AM → Cache stored, TTL = 10 minutes
Request 2: 10:09 AM → Cache HIT (still valid)
Request 3: 10:11 AM → Cache MISS (expired)
  → Fresh API call
  → Re-cached
```

---

## Rate Limit Handling

### Scenario: API Returns 429

**Without Retry Logic (Old):**
```
Send request → 429 Error → Return to user ❌
User frustrated, has to retry manually
```

**With Retry Logic (New):**
```
Send request
  ↓
GET 429 Rate Limited
  ↓
Wait 1 second
  ↓
Retry #1 → Still 429
  ↓
Wait 2 seconds
  ↓
Retry #2 → SUCCESS ✅
  ↓
Return response (user doesn't know about retry!)
  ↓
Log: "Recovered from rate limit after 2 retries"
```

---

## Log Output Examples

### Success Log (Pretty Format)
```
📋 REQUEST LOG:
{
  "timestamp": "2026-04-19T10:30:45.123Z",
  "requestId": "req_1713612645123_000001",
  "endpoint": "/api/chat",
  "caseType": "police",
  "userQuery": "I was arrested without a warrant",
  "inputTokens": 2450,
  "outputTokens": 320,
  "totalTokens": 2770,
  "responseTime": 1250,
  "status": "success",
  "model": "claude-sonnet-4-20250514",
  "cacheHit": false
}
```

### Cached Response Log
```
📋 REQUEST LOG:
{
  "timestamp": "2026-04-19T10:31:15.456Z",
  "requestId": "req_1713612645123_000002",
  "endpoint": "/api/chat",
  "caseType": "police",
  "userQuery": "I was arrested without a warrant",
  "inputTokens": 0,
  "outputTokens": 0,
  "totalTokens": 0,
  "responseTime": 5,
  "status": "cached",
  "cacheHit": true
}
```

### Error Log
```
📋 REQUEST LOG:
{
  "timestamp": "2026-04-19T10:32:00.789Z",
  "requestId": "req_1713612645123_000003",
  "endpoint": "/api/chat",
  "caseType": "workplace",
  "userQuery": "Very long detailed case...",
  "inputTokens": 0,
  "outputTokens": 0,
  "totalTokens": 0,
  "responseTime": 45,
  "status": "error",
  "error": "Context too large: 9200 tokens (max: 8000)"
}
```

### Rate Limit Log
```
📋 REQUEST LOG:
{
  "timestamp": "2026-04-19T10:33:10.321Z",
  "requestId": "req_1713612645123_000004",
  "endpoint": "/api/chat",
  "caseType": "general",
  "userQuery": "Query...",
  "inputTokens": 0,
  "outputTokens": 0,
  "totalTokens": 0,
  "responseTime": 3500,
  "status": "rate_limited",
  "error": "Rate limited. Retry after 60000ms"
}
```

---

## Monitoring Dashboard (Pseudocode)

```typescript
// Get live statistics
import { getCacheStats } from './utils/cacheManager.js';

const stats = getCacheStats();
console.log(stats);
// {
//   responseCache: {
//     size: 47,
//     maxSize: 100,
//     entries: 47
//   }
// }

// Calculate metrics from logs
const logs = readLogsFromFile();
const successRate = logs.filter(l => l.status === 'success').length / logs.length;
const cacheHitRate = logs.filter(l => l.cacheHit).length / logs.length;
const avgResponseTime = logs.reduce((sum, l) => sum + l.responseTime) / logs.length;
const totalTokens = logs.reduce((sum, l) => sum + l.totalTokens, 0);

console.log(`
  📊 API METRICS
  Success Rate: ${(successRate * 100).toFixed(1)}%
  Cache Hit Rate: ${(cacheHitRate * 100).toFixed(1)}%
  Avg Response Time: ${avgResponseTime.toFixed(0)}ms
  Total Tokens Used: ${totalTokens.toLocaleString()}
  Cache Size: ${stats.responseCache.size}/${stats.responseCache.maxSize}
`);
```

---

## Request/Response Flow Diagram

```
Client Request
    │
    ├─→ Validate input (message, language, caseType)
    │
    ├─→ Generate cache key from (caseType, query, context)
    │
    ├─→ Check cache
    │   ├─ HIT → Return cached + log "cached" → End ✓
    │   └─ MISS → Continue
    │
    ├─→ Extract case-specific context (tokenCounter estimates)
    │
    ├─→ Build system prompt + user message
    │
    ├─→ Estimate total tokens
    │   ├─ > 8000 → Return error + log "error" → End ✗
    │   └─ ≤ 8000 → Continue
    │
    ├─→ Call API with retry logic
    │   ├─ 429 → Exponential backoff, retry up to 2x
    │   ├─ SUCCESS → Cache response + log "success" → Stream
    │   └─ OTHER ERROR → Log "error" + return error
    │
    └─→ Log final request stats + stream response to client
```

---

## Configuration Quick Start

To adjust limits or cache settings:

**Token Limits** (`src/utils/tokenCounter.ts`):
```typescript
const TOKENS_PER_CHAR = 0.25;  // Adjust estimation
const TOKENS_PER_WORD = 1.3;   // Adjust estimation
```

**Cache Settings** (`src/utils/cacheManager.ts`):
```typescript
new CacheManager<string>(
  100,              // Change max size
  10 * 60 * 1000   // Change TTL (ms)
)
```

**Retry Settings** (`src/utils/retryHandler.ts`):
```typescript
{
  maxRetries: 2,          // Max retry attempts
  initialDelayMs: 1000,   // First wait
  maxDelayMs: 60000,      // Max wait
  backoffMultiplier: 2    // Growth rate
}
```

---

## Cost Savings Analysis

### Before Enhancement
- **Scenario**: 1000 requests per day
- **Avg tokens per request**: 65,000 (full PDFs in prompt)
- **Daily tokens**: 65,000,000
- **Cost at $0.003/1K tokens**: **$195/day**

### After Enhancement
- **Scenario**: 1000 requests per day
- **Cache hit rate**: 40% (400 cached)
- **Non-cached requests**: 600 × 3,500 tokens = 2,100,000
- **Cached requests**: 400 × 0 tokens = 0
- **Daily tokens**: 2,100,000
- **Cost**: ~**$6.30/day**
- **Savings**: **97% reduction** 🎉

*(Calculations based on Claude Sonnet pricing)*

---

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| "Context too large" | User query + context exceeds 8000 | Summarize query or reduce context |
| Frequent cache misses | Each request slightly different | Check if users can ask same way |
| High retry count in logs | API frequently rate limited | Implement request throttling |
| Memory usage increasing | Cache not cleaning up | Ensure cleanup interval runs (1/min) |
| Token estimates seem off | Text with code/special chars | Use word-based estimate as fallback |

