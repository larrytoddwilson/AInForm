# API Reference

Base URL: `https://your-domain.com/api`

## Authentication

Most endpoints require a tenant API key in the `Authorization` header:

```
Authorization: Bearer sk_your_api_key
```

Public endpoints (session, complete) use anonymous sessions.

## Endpoints

### Session Management

#### POST /api/session

Create an anonymous session for the widget.

**Request:**
```json
{
  "tenantId": "cuid",
  "formId": "cuid" // optional
}
```

**Response:**
```json
{
  "sessionId": "uuid",
  "config": {
    "form": { /* form schema */ },
    "branding": { /* theme tokens */ },
    "proactive": { /* trigger config */ }
  }
}
```

### AI Completions

#### POST /api/complete (SSE)

Stream AI completions for chat or field assists.

**Headers:**
```
Accept: text/event-stream
```

**Request:**
```json
{
  "sessionId": "uuid",
  "formId": "cuid", // optional
  "fieldId": "string", // for field-level AI
  "messages": [
    { "role": "user", "content": "What's your refund policy?" }
  ],
  "input": "user typed text", // for ai_suggest
  "event": "onChange" | "onSubmit" | "button"
}
```

**SSE Stream:**
```
event: chunk
data: {"text": "Here", "usage": null}

event: chunk
data: {"text": " is", "usage": null}

event: done
data: {"finish": true, "usage": {"prompt": 120, "completion": 50}}
```

**Event Types:**
- `chunk`: Incremental token
- `done`: Stream complete
- `error`: Error occurred

### Forms

#### POST /api/forms

Create or update a form (requires auth).

**Request:**
```json
{
  "name": "Support Intake",
  "schemaJson": { /* field definitions */ },
  "promptsJson": { /* prompt templates by fieldId */ },
  "brandingJson": { /* theme tokens */ },
  "triggersJson": { /* event triggers */ }
}
```

**Response:**
```json
{
  "id": "cuid",
  "tenantId": "cuid",
  "name": "Support Intake",
  "createdAt": "2025-01-15T10:00:00Z"
}
```

#### GET /api/forms/:id

Fetch form configuration (requires auth).

**Response:**
```json
{
  "id": "cuid",
  "name": "Support Intake",
  "schemaJson": { /* ... */ },
  "promptsJson": { /* ... */ },
  "brandingJson": { /* ... */ },
  "triggersJson": { /* ... */ }
}
```

### Validation

#### POST /api/validate

Run AI validation on a field value.

**Request:**
```json
{
  "sessionId": "uuid",
  "fieldId": "email",
  "value": "user@example.com"
}
```

**Response:**
```json
{
  "valid": true,
  "reason": "Valid business email"
}
```

### Knowledge & RAG

#### POST /api/rag/sync

Ingest documents for RAG (requires auth).

**Request:**
```json
{
  "tenantId": "cuid",
  "knowledgeId": "cuid",
  "documents": [
    {
      "docId": "doc-1",
      "text": "Our refund policy...",
      "metadata": { "source": "help-center" }
    }
  ]
}
```

**Response:**
```json
{
  "jobId": "uuid",
  "status": "processing",
  "chunksQueued": 12
}
```

### Analytics

#### GET /api/events

Fetch analytics events (requires auth).

**Query Params:**
- `tenantId`: Filter by tenant
- `formId`: Filter by form
- `type`: Event type (completion, validation, etc.)
- `cursor`: Pagination cursor
- `limit`: Results per page (default 100, max 1000)

**Response:**
```json
{
  "events": [
    {
      "id": "cuid",
      "type": "completion",
      "payload": { /* ... */ },
      "createdAt": "2025-01-15T10:00:00Z"
    }
  ],
  "nextCursor": "base64_cursor"
}
```

#### POST /api/insights/query

Query aggregated insights (requires auth).

**Request:**
```json
{
  "tenantId": "cuid",
  "formId": "cuid", // optional
  "startDate": "2025-01-01",
  "endDate": "2025-01-31",
  "metrics": ["sentiment", "topics", "conversions"]
}
```

**Response:**
```json
{
  "sentiment": {
    "positive": 0.65,
    "neutral": 0.25,
    "negative": 0.10
  },
  "topics": [
    { "topic": "refund policy", "count": 45 },
    { "topic": "technical support", "count": 32 }
  ],
  "conversions": {
    "started": 1200,
    "completed": 840,
    "rate": 0.70
  }
}
```

## Error Responses

All errors return:
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": { /* optional */ }
}
```

**Common Status Codes:**
- 400: Bad Request (invalid input)
- 401: Unauthorized (missing/invalid API key)
- 403: Forbidden (insufficient permissions)
- 404: Not Found
- 429: Rate Limit Exceeded
- 500: Internal Server Error

## Rate Limits

- Anonymous sessions: 100 requests/hour per IP
- Authenticated: 10,000 requests/hour per tenant
- SSE streams: 20 concurrent per session

Headers:
```
X-RateLimit-Limit: 10000
X-RateLimit-Remaining: 9850
X-RateLimit-Reset: 1642262400
```

## Webhooks

Configure webhooks in Studio settings to receive events:

**Payload:**
```json
{
  "event": "form.submitted",
  "tenantId": "cuid",
  "formId": "cuid",
  "conversationId": "cuid",
  "data": {
    "slots": { /* collected values */ },
    "submittedAt": "2025-01-15T10:00:00Z"
  }
}
```

**Event Types:**
- `form.submitted`
- `conversation.completed`
- `moderation.flagged`

**Verification:**
Webhook requests include `X-AInForm-Signature` header with HMAC-SHA256 signature.
