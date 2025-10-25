# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2025-10-25

### Added - MVP Release (Milestone 1)

#### Core Infrastructure
- Monorepo structure with Turbo
- TypeScript configuration across all packages
- ESLint and Prettier for code quality
- Tailwind CSS for styling

#### Data Layer
- Prisma schema with all core models (Tenant, User, Form, Conversation, Message, KnowledgeSource, DocumentChunk, EventLog, ApiKey)
- PostgreSQL with pgvector extension support for RAG
- Redis for session management and caching
- Seed script with demo tenant and example forms

#### AI Provider Abstraction
- Provider interface for multi-model support
- OpenAI provider with streaming completions, moderation, and embeddings
- Anthropic provider with streaming completions
- Provider factory for easy switching and configuration

#### Orchestration Engine
- Prompt template engine with variable binding
- Slot-based conversation memory
- Slot filling with validation and conflict detection
- PII redaction with configurable patterns
- Content moderation integration (OpenAI)
- Streaming response orchestration

#### API Endpoints
- `POST /api/session` - Create anonymous sessions
- `POST /api/complete` - SSE streaming completions
- `POST /api/forms` - Create/update forms
- `GET /api/forms` - Retrieve forms
- `GET /api/events` - Query analytics events

#### Embeddable Widget
- Web Component implementation (`<ai-forms-widget>`)
- Chat interface with streaming responses
- Theming support via CSS custom properties
- Configurable position and appearance
- SSE client for real-time streaming
- Mobile-responsive design

#### Studio Application
- Next.js 14 App Router setup
- Homepage with feature overview
- Forms page (placeholder)
- Demo page with embedded widget
- Global styling with Tailwind
- API route integration

#### Documentation
- README.md with quick start guide
- ARCHITECTURE.md with system design
- API.md with endpoint documentation
- SECURITY.md with security practices
- DECISIONS.md with ADRs
- OPERATIONS.md with deployment guides
- DEMO.md with step-by-step testing instructions

### Technical Details

- **Languages**: TypeScript 5.3
- **Frameworks**: Next.js 14, React 18
- **Database**: PostgreSQL 14+ with pgvector
- **Cache**: Redis 6+
- **AI Providers**: OpenAI (GPT-4 Turbo), Anthropic (Claude 3.5 Sonnet)
- **Testing**: Vitest, Playwright (configured, tests pending)
- **Deployment**: Vercel-ready, Docker support

### Known Limitations

- No UI for form builder (API-only for MVP)
- RAG ingestion not fully implemented
- Analytics dashboard is placeholder
- No authentication/RBAC enforcement yet
- Tests are configured but not yet written
- Moderation is optional and uses OpenAI only

### Next Milestones

- **Milestone 2**: Proactive engagement, AI field types, RAG implementation
- **Milestone 3**: Feedback intelligence, sentiment analysis, topic clustering
- **Milestone 4**: HITL, localization, advanced analytics
