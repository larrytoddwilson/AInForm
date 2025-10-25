# Architectural Decision Records

This file tracks key design decisions and their rationale.

---

## ADR-001: Monorepo with Turbo

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
We need to share code between Studio, Widget, and Core while maintaining independent deployment.

**Decision:**
Use npm workspaces + Turbo for monorepo orchestration.

**Rationale:**
- Simplifies dependency management
- Shared build cache improves CI times
- Native npm support; no additional tooling (vs. Lerna)

**Consequences:**
- Simpler than separate repos
- Requires discipline to avoid circular dependencies

---

## ADR-002: Web Component for Widget

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Widget must embed in any website (React, Vue, vanilla JS, etc.).

**Decision:**
Build widget as native Web Component (`<ai-forms-widget>`).

**Rationale:**
- Framework-agnostic; works anywhere
- Scoped styles prevent CSS conflicts
- Standard browser API; no runtime dependencies

**Consequences:**
- No React/Vue niceties (hooks, reactivity)
- Manual state management
- Shadow DOM can complicate styling (mitigated with CSS custom properties)

**Alternatives Considered:**
- React component: Too opinionated; requires React on host site
- iframe: Harder to theme; cross-origin messaging complexity

---

## ADR-003: SSE for Streaming

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need to stream AI tokens to both Studio and Widget in real-time.

**Decision:**
Use Server-Sent Events (SSE) via `POST /api/complete`.

**Rationale:**
- Native browser support (EventSource API)
- Simpler than WebSockets (no upgrade handshake)
- Works over HTTP/2; auto-reconnects
- Compatible with serverless (no persistent connections)

**Consequences:**
- Unidirectional (client cannot send mid-stream; acceptable for our use case)
- Fallback to polling for old browsers (IE11) if needed

**Alternatives Considered:**
- WebSockets: Overkill; requires sticky sessions
- Long polling: Higher latency; more complex

---

## ADR-004: Prisma for ORM

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need type-safe database access with migration management.

**Decision:**
Use Prisma with PostgreSQL.

**Rationale:**
- Excellent TypeScript integration
- Declarative schema with auto-generated types
- Built-in migration CLI
- Supports pgvector extension (for RAG embeddings)

**Consequences:**
- Learning curve for SQL experts
- Query builder less flexible than raw SQL (acceptable trade-off)

**Alternatives Considered:**
- TypeORM: More complex; less TS-friendly
- Drizzle: Newer; smaller ecosystem
- Knex: No type safety

---

## ADR-005: OpenAI + Anthropic Provider Abstraction

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Must support multiple AI providers for redundancy and model selection.

**Decision:**
Define `LLMProvider` interface; implement OpenAIProvider and AnthropicProvider.

**Rationale:**
- Decouples orchestrator from provider specifics
- Easy to add new providers (Cohere, Google, local models)
- Enables model routing policies (cost, latency, quality)

**Consequences:**
- Abstraction must accommodate provider quirks (tool calling, streaming formats)
- Slight overhead vs. direct SDK usage

---

## ADR-006: JSON Schema in Form.schemaJson

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Form definitions need to be flexible, versionable, and compatible with AI outputs.

**Decision:**
Store form schema as JSON in a single `schemaJson` column.

**Rationale:**
- Flexible; no DB migration for new field types
- Compatible with JSON Schema standard
- AI can generate/modify schemas programmatically
- Easy to version (store full schema snapshot per version)

**Consequences:**
- Cannot query individual fields via SQL (mitigated by JSONB + indexes if needed)
- Schema validation happens at app layer (Zod)

**Alternatives Considered:**
- Relational: One table per field type → too rigid
- GraphQL schema: Overkill; not JSON-compatible

---

## ADR-007: Logic-Light Orchestration

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Traditional form builders require complex conditional logic trees that are hard to maintain.

**Decision:**
Use AI to plan next questions; orchestrator enforces slot constraints (required, types) but avoids deep branching.

**Rationale:**
- Scales to complex workflows without combinatorial explosion
- More natural UX (conversational vs. rigid forms)
- Easier to extend (add new slots without rewriting logic)

**Consequences:**
- Less deterministic (AI may ask redundant questions)
- Requires prompt engineering to guide behavior
- Need fallback for low-confidence scenarios

**Mitigation:**
- Provide "required slots" list as hard constraint
- Allow admin to pin specific question order for critical flows

---

## ADR-008: Slot-Based Memory vs. Full Context

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Long conversations can exceed context windows; need efficient memory.

**Decision:**
Store collected values in `Conversation.slotsJson` (normalized key-value pairs); summarize history when context limit approached.

**Rationale:**
- Slots are compressed representation of structured data
- Avoids re-sending full chat history on every turn
- Compatible with RAG (slots used to query knowledge base)

**Consequences:**
- Nuance lost in summarization (acceptable for data collection)
- Requires conflict resolution when values change

---

## ADR-009: pgvector for RAG

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need to retrieve relevant document chunks for RAG with low latency.

**Decision:**
Use pgvector extension in PostgreSQL for embedding storage and similarity search.

**Rationale:**
- Native Postgres; no separate vector DB
- Excellent performance for <1M vectors
- Simplifies ops (one DB to manage)
- Supports HNSW indexes for fast ANN search

**Consequences:**
- Not optimal for >10M vectors (future: Pinecone, Qdrant)
- Requires Postgres 12+ with extension installed

**Alternatives Considered:**
- Pinecone: SaaS; adds cost and latency
- Qdrant: Self-hosted; extra operational complexity
- Weaviate: Overkill for MVP

---

## ADR-010: Redis for Ephemeral State

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need fast access to session state, rate limits, and job queues.

**Decision:**
Use Redis for:
- Session tokens (TTL 24h)
- Rate limit counters
- Background job queues (Bull)

**Rationale:**
- In-memory; sub-millisecond latency
- Built-in TTL for auto-expiration
- Pub/sub for job queues

**Consequences:**
- Ephemeral; data lost on restart (acceptable for sessions)
- Not suitable for durable data (use Postgres)

---

## ADR-011: Default to OpenAI for MVP

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need to choose default provider for demonstrations and examples.

**Decision:**
Use OpenAI GPT-4 Turbo as default; Anthropic Claude as optional upgrade.

**Rationale:**
- OpenAI has built-in moderation API
- Wider model selection (embeddings, fine-tuning)
- Function calling well-documented

**Consequences:**
- Users must provide OpenAI key
- Anthropic remains optional (less testing coverage initially)

**Mitigation:**
- Ensure provider abstraction works with both
- Document switching in README

---

## ADR-012: Next.js API Routes for Backend

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need REST and SSE endpoints; prefer to avoid separate backend service for MVP.

**Decision:**
Use Next.js 14 API routes in `apps/studio/app/api/`.

**Rationale:**
- Co-located with Studio UI
- Supports SSE via Response streaming
- Built-in API auth middleware (NextAuth)
- Deploys to Vercel or Docker easily

**Consequences:**
- Tightly coupled with Studio (future: separate API service for scale)
- Edge runtime has limitations (no native modules)

**Future:**
If API scales independently, extract to standalone Express/Fastify service.

---

## ADR-013: Vitest + Playwright for Testing

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need fast unit tests and reliable E2E coverage.

**Decision:**
- Vitest for unit/integration tests
- Playwright for E2E browser tests

**Rationale:**
- Vitest: Vite-native; faster than Jest; ESM-first
- Playwright: Cross-browser; better DevX than Cypress

**Consequences:**
- Two test runners (acceptable; different purposes)
- Playwright requires headless browsers in CI

---

## ADR-014: Tailwind + Radix UI

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need accessible, themeable UI components for Studio.

**Decision:**
Use Tailwind CSS + Radix UI primitives.

**Rationale:**
- Tailwind: Utility-first; fast iteration
- Radix: Unstyled, accessible components (no opinionated design)
- shadcn/ui pattern for customizable components

**Consequences:**
- Larger initial learning curve
- Excellent a11y out of the box

---

## ADR-015: Environment-Based Config

**Date:** 2025-01-15

**Status:** Accepted

**Context:**
Need to configure providers, database, secrets across dev/staging/prod.

**Decision:**
Use `.env` files; validate with Zod on startup.

**Rationale:**
- Standard; works with Vercel, Docker, etc.
- No config service needed for MVP
- Fail-fast validation prevents runtime errors

**Consequences:**
- Must document all env vars in README
- Secrets in plaintext locally (mitigated by .env.local + .gitignore)

---

**Note:** New ADRs should be added above with sequential numbering.
