# AInForm

**AI-Powered Conversational Forms with RAG**

AInForm is a complete, single-app platform for building intelligent conversational forms that can answer user questions using your own knowledge base. Built with Next.js 14, Supabase, OpenAI, and pgvector.

## Features

- **Retrieval-Augmented Generation (RAG)**: Ground AI responses in your knowledge base using semantic search
- **Streaming Responses**: Real-time SSE streaming for smooth user experience
- **Embeddable Widget**: Drop a simple script tag on any website
- **Smart Slot Filling**: Automatically extract and validate structured data from conversations
- **Multi-Source Ingestion**: Support for text snippets, URLs, PDFs, and more
- **Analytics Dashboard**: Track conversation metrics and completion rates
- **Type-Safe**: Full TypeScript support throughout

## Quick Start

### Prerequisites

- Node.js 20+ and pnpm installed
- A Supabase account (free tier works!)
- An OpenAI API key

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to finish provisioning (2-3 minutes)
3. Go to **Settings** → **API** and copy:
   - Project URL (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon` `public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` `secret` key (`SUPABASE_SERVICE_ROLE_KEY`)

4. Go to **SQL Editor** and paste the entire contents of `supabase.sql`
5. Click **Run** to create all tables, indexes, and functions

### 3. Get Your OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com)
2. Sign in or create an account
3. Go to **API Keys** and create a new key
4. Copy the key (starts with `sk-`)

### 4. Configure Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with your values:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENAI_API_KEY=sk-your-openai-api-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Build and Run

```bash
# Build the embeddable widget
pnpm build:widget

# Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)!

## Tutorial: Your First Form

### 1. Create a Form

1. Navigate to **Forms** → **Create New Form**
2. Fill in:
   - **Title**: "Product Feedback Form"
   - **Purpose**: "Collect detailed feedback about our product"
   - **Tone**: "Friendly"
3. Add required fields:
   - `product_name` (Text) - "Which product are you reviewing?"
   - `rating` (Number) - "Rate it from 1 to 10"
   - `feedback` (Text) - "Share your detailed feedback"
4. Click **Create Form**

### 2. Ingest Knowledge

1. Go to **Ingest Content**
2. Select your form
3. Add content via:
   - **Text**: Paste product docs
   - **URL**: Fetch from your website
   - **File**: Upload a PDF

Or use CLI:
```bash
pnpm ingest:text <form_id> "Product Info" "Our product features..."
```

### 3. Test & Embed

**Preview**: Click the eye icon on your form to test the chat

**Embed**: Copy the embed code and add to your site:
```html
<script src="http://localhost:3000/convo-widget.js" defer></script>
<script>
  window.Convo.mount({ formId: 'your-form-id', target: '#convo' });
</script>
<div id="convo"></div>
```

### 4. View Analytics

Go to **Dashboard** to see:
- Total conversations
- Completion rate
- Average duration
- Trends over time

## Architecture

```
app/                    # Next.js 14 App Router
├── page.tsx           # Homepage
├── dashboard/         # Analytics
├── forms/             # Form management
├── ingest/            # Content ingestion
├── embed/[formId]/    # Chat interface
└── api/               # API routes
    ├── forms/         # CRUD operations
    ├── conversation/  # Start conversations
    ├── message/       # SSE streaming
    └── ingest/        # Content processing

lib/                   # Core utilities
├── llm.ts            # OpenAI integration
├── rag.ts            # RAG pipeline
├── slots.ts          # Slot management
├── chunking.ts       # Text chunking
└── supabase.ts       # Database client

widget/               # Embeddable widget
scripts/              # CLI ingestion tools
tests/                # Vitest tests
```

## How It Works

**Ingestion**: Content → Chunks (1000 chars) → Embeddings (OpenAI) → pgvector

**Conversation**: User question → Embed → Semantic search → Retrieve top K chunks → LLM with context → Stream response

**Slot Filling**: Extract structured data from natural conversation → Validate → Store

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to [vercel.com](https://vercel.com)
3. Add environment variables
4. Deploy!

Update `.env.local`:
```bash
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

## Widget Options

**Inline mode**:
```javascript
window.Convo.mount({
  formId: 'your-form-id',
  target: '#convo',
  mode: 'inline'
});
```

**Bubble mode** (floating button):
```javascript
window.Convo.mount({
  formId: 'your-form-id',
  mode: 'bubble'
});
```

## Development

```bash
# Run tests
pnpm test

# Run with UI
pnpm test:ui

# Lint
pnpm lint

# Build for production
pnpm build
pnpm start
```

## Troubleshooting

**Embedding dimension mismatch**: Ensure `EMBEDDING_DIM=1536` and using `text-embedding-3-small`

**API errors**: Check environment variables and verify `supabase.sql` ran successfully

**SSE not streaming**: Vercel has 60s timeout - reduce `max_tokens` or upgrade plan

**Widget not loading**: Run `pnpm build:widget` and check script URL matches `NEXT_PUBLIC_APP_URL`

**No relevant info**: Lower `min_similarity` in form config or verify content was ingested

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Supabase Postgres + pgvector
- **AI**: OpenAI (GPT-4, text-embedding-3-small)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Testing**: Vitest
- **Build**: esbuild (widget)

## License

MIT

## Support

Open a [GitHub Issue](https://github.com/your-username/ainform/issues) for questions or bug reports.

---

Built with ❤️ for developers who want RAG-powered forms without the complexity.
