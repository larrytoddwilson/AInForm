# Architecture

## Overview

AInForm is a multi-tenant platform for creating AI-powered forms and conversational chat widgets. The system supports:

- Structured data collection with AI-enhanced fields
- Conversational slot filling with minimal hard-coded logic
- RAG-based retrieval for answering user questions from company data
- Real-time streaming of AI responses via SSE
- Embeddable widget with theming and proactive engagement

## System Components

### 1. Studio (Next.js App)

Admin interface for:
- Form Builder: Visual editor for creating forms with AI fields
- Prompt Builder: Template editor with variable binding and test runs
- Knowledge Management: Ingest and index company data for RAG
- Analytics Dashboard: Conversion metrics, sentiment, topic clustering
- Settings: API keys, RBAC, retention policies

### 2. Core Package

Domain logic and orchestration:
- **Providers**: Abstraction over OpenAI and Anthropic SDKs with streaming support
- **Orchestrator**: Prompt templating, slot filling, moderation, RAG retrieval
- **Schemas**: Zod validators for form schemas and AI outputs
- **Guardrails**: PII redaction, content moderation, rate limiting

### 3. Widget Package

Embeddable Web Component (`<ai-forms-widget>`):
- Dual-mode UI: Chat and Form tabs
- SSE client for real-time streaming
- Accept-to-fill controls for writing AI suggestions to structured fields
- Theming via CSS custom properties
- Proactive engagement based on behavioral triggers

### 4. SDK Package

Lightweight JavaScript SDK for:
- Embedding the widget
- Calling public APIs programmatically
- Session management

## Data Flow

```
User → Widget → SSE /api/complete → Orchestrator → Provider (OpenAI/Anthropic)
                      ↓
                  EventLog
                      ↓
                 Analytics Jobs
```

### Detailed Flow

1. **Session Initialization**
   - Widget calls `POST /api/session` with tenant/form IDs
   - Server creates anonymous session, returns config and sessionId

2. **User Interaction**
   - User types in field or chat message
   - Widget triggers completion request via `POST /api/complete` (SSE)

3. **Orchestration**
   - Orchestrator binds form inputs and conversation slots into prompt template
   - Optionally performs RAG retrieval for context
   - Applies moderation and PII redaction
   - Calls provider's `streamChat()` method

4. **Streaming Response**
   - Provider yields token chunks
   - Orchestrator forwards chunks via SSE
   - Widget renders incremental updates

5. **Completion**
   - User accepts AI suggestion or submits form
   - Structured data saved to `Conversation.slotsJson`
   - Event logged to `EventLog`

6. **Analytics**
   - Background jobs process events for sentiment, topics, conversions
   - Dashboard displays insights

## Data Model

### Core Entities

- **Tenant**: Multi-tenant isolation boundary
- **Form**: Schema (fields + AI config), prompts, branding, triggers
- **Conversation**: Session state, messages, collected slots
- **Message**: Individual chat turns (user/assistant/system)
- **KnowledgeSource**: RAG data source (web, file, Notion, etc.)
- **DocumentChunk**: Indexed chunks with embeddings (pgvector)
- **EventLog**: Audit trail and analytics events

### Form Schema Structure

Stored as JSON in `Form.schemaJson`:

```json
{
  "fields": [
    {
      "id": "name",
      "type": "text",
      "label": "Full Name",
      "required": true,
      "bindToSlot": "name"
    },
    {
      "id": "description",
      "type": "textarea",
      "label": "Describe the issue",
      "ai": {
        "type": "ai_suggest",
        "prompt": "Rewrite as a clear summary: {{description}}"
      }
    }
  ],
  "requiredSlots": ["name", "email"],
  "branding": { "theme": "light", "primary": "#0ea5e9" },
  "triggers": { "proactive": { "timeOnPageMs": 30000 } }
}
```

## Provider Abstraction

Interface in `packages/core/providers`:

```typescript
interface LLMProvider {
  name: 'openai' | 'anthropic';
  streamChat(messages, opts): AsyncIterable<StreamChunk>;
  moderate?(text): Promise<ModerationResult>;
  embed?(texts): Promise<number[][]>;
}
```

Implementations:
- `OpenAIProvider`: Uses `openai` SDK, supports `gpt-4-turbo`, moderation API
- `AnthropicProvider`: Uses `@anthropic-ai/sdk`, supports `claude-3-opus`

## Orchestrator

Responsibilities:
1. **Prompt Templating**: Bind variables from form inputs and slots; escape missing values
2. **Slot Filling**: Track required slots; ask clarifying questions; detect conflicts
3. **Moderation**: Pre-flight toxicity check; redact PII where configured
4. **RAG**: Embed query, retrieve top-k chunks, assemble context window with citations
5. **Schema Validation**: Validate JSON outputs with Zod; retry with correction instructions
6. **Tool Calling**: Execute function calls via signed server functions

## Security

- **RBAC**: Owner, Admin, Analyst roles per tenant
- **Encryption**: TLS in transit; at-rest encryption for PII fields
- **Audit Logs**: All prompt changes, API calls, moderation events
- **PII Redaction**: Configurable patterns for emails, SSNs, credit cards
- **Rate Limiting**: Per-tenant quotas; IP-based throttling
- **CORS**: Allowlist for widget origins

See [SECURITY.md](./SECURITY.md) for details.

## Deployment

- **Studio**: Deployed as Next.js app (Vercel/self-hosted)
- **Widget**: Static bundle served from CDN
- **Database**: PostgreSQL with pgvector extension
- **Cache**: Redis for sessions and rate limiting
- **Monitoring**: Logs to stdout; metrics via Prometheus/Datadog

See [OPERATIONS.md](./OPERATIONS.md) for runbooks.

## Scalability

- **Horizontal**: Stateless API; scale Studio instances behind load balancer
- **Caching**: Redis for session state, rate limits, and frequent queries
- **Database**: Connection pooling; read replicas for analytics
- **Streaming**: SSE for low latency; fallback to polling if needed
- **Async Jobs**: Bull queues for RAG ingestion and analytics

## Future Enhancements

- Fine-tuning pipeline with evaluation harness
- Self-hosted model support (Ollama, vLLM)
- Advanced model routing (A/B testing, cost optimization)
- Human-in-the-loop review queues
- Multi-language support with i18n
- Marketplace for community templates
