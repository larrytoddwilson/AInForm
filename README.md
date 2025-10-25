# AInForm - AI-Powered Forms + On-Site Chat

An intelligent forms and chat platform that combines structured data collection with conversational AI to deliver personalized, on-brand user experiences.

## Features

- **AI-Powered Form Fields**: Auto-suggestions, validations, choice builders, and intelligent extractions
- **Conversational Data Capture**: Logic-light slot filling with natural language understanding
- **Embeddable Widget**: Web component for seamless integration into any website
- **RAG-Enabled Answers**: Train on your company data for contextual, accurate responses
- **Proactive Engagement**: Behavioral triggers for timely user assistance
- **Multi-Provider Support**: OpenAI and Anthropic with unified interface
- **Streaming Responses**: Real-time SSE-based token streaming
- **Analytics & Insights**: Sentiment analysis, topic clustering, and growth opportunities

## Quick Start

**Choose your preferred method:**

### ⚡ Option 1: Standalone HTML Demo (Instant - No Installation)

1. Open `demo-standalone.html` in your browser
2. Interact with the UI immediately
3. See mock AI responses without any setup

**Perfect for:** Quick preview, sharing demos, understanding the UX.

### 🐳 Option 2: Docker Setup (Recommended - 5 Minutes)

```bash
# 1. Create .env file
cp .env.docker .env

# 2. Add your OpenAI API key to .env
# OPENAI_API_KEY=sk-your-key-here

# 3. Start everything with one command
docker-compose up

# 4. Visit http://localhost:3000
```

**Perfect for:** Testing with real AI, no manual dependency installation.

### 🛠️ Option 3: Manual Installation (Full Control)

**Prerequisites:** Node.js 20+, PostgreSQL 14+, Redis 6+

```bash
# Install dependencies
npm install

# Set up environment
cp apps/studio/.env.example apps/studio/.env
# Edit .env with your API keys and database URL

# Initialize database
npm run db:push
npm run db:seed

# Build packages
cd packages/core && npm run build && cd ../..
cd packages/widget && npm run build && cd ../..

# Start development server
npm run dev
```

Visit `http://localhost:3000` to access the Studio.

**📖 See [QUICKSTART.md](./QUICKSTART.md) for detailed instructions on all methods.**

### Embed the Widget

Add this snippet to any HTML page:

```html
<script src="https://your-domain.com/widget/ai-forms-widget.js"></script>
<ai-forms-widget
  tenant="your-tenant-id"
  form="your-form-id"
  theme="light"
></ai-forms-widget>
```

## Architecture

AInForm is a monorepo with:

- **apps/studio**: Next.js 14 admin dashboard for creating forms, configuring prompts, and viewing analytics
- **packages/core**: Domain logic, orchestration, provider abstractions, and prompt templating
- **packages/widget**: Embeddable Web Component with chat and form interfaces
- **packages/sdk**: JavaScript SDK for embedding and API calls

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed design.

## Documentation

- [Architecture](./ARCHITECTURE.md) - System design and data flow
- [API Reference](./API.md) - REST and SSE endpoint documentation
- [Security](./SECURITY.md) - Security practices, RBAC, and privacy controls
- [Operations](./OPERATIONS.md) - Deployment, monitoring, and maintenance
- [Decisions](./DECISIONS.md) - Architectural decision records

## Development

```bash
# Run tests
npm test

# Run E2E tests
npm run test:e2e

# Lint and format
npm run lint
npm run format

# Build all packages
npm run build
```

## Tech Stack

- **Frontend**: Next.js 14, React 18, TailwindCSS
- **Backend**: Node 20, Prisma, PostgreSQL, Redis
- **AI**: OpenAI SDK, Anthropic SDK
- **Testing**: Vitest, Playwright
- **Tooling**: TypeScript, ESLint, Prettier, Turbo

## License

MIT

## Support

For issues and questions, please open a GitHub issue.
