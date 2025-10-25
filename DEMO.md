# Demo Guide

This guide will help you run the AInForm MVP and see it in action.

## Prerequisites

Before starting, ensure you have:

- Node.js 20+ installed
- PostgreSQL 14+ running locally with pgvector extension
- Redis 6+ running locally
- OpenAI API key (required for MVP)
- Anthropic API key (optional)

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up PostgreSQL with pgvector

```bash
# Connect to PostgreSQL
psql postgres

# Create database
CREATE DATABASE ainform;

# Connect to the database
\c ainform

# Install pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

# Exit
\q
```

### 3. Configure Environment Variables

Create `apps/studio/.env`:

```bash
# Database
DATABASE_URL=postgresql://localhost:5432/ainform

# Redis
REDIS_URL=redis://localhost:6379

# AI Providers (at least one required)
OPENAI_API_KEY=sk-your-openai-key-here
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key-here

# Security
ENCRYPTION_KEY=$(openssl rand -hex 32)
NEXTAUTH_SECRET=$(openssl rand -hex 32)
NEXTAUTH_URL=http://localhost:3000

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Data Residency
DATA_RESIDENCY=us

# Node Environment
NODE_ENV=development
```

### 4. Initialize Database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed with demo data
npm run db:seed
```

You should see output like:

```
🌱 Seeding database...
✓ Created tenant: Demo Company
✓ Created user: admin@demo.com
✓ Created API key: sk_test_demo
  Full key (save this): sk_test_demo1234567890
✓ Created form: Support Intake (ID: clxxx...)
✓ Created form: Product Feedback (ID: clyyy...)
✓ Created knowledge source: Help Center Articles
✓ Created sample document chunk

✅ Seeding complete!

Demo credentials:
  Email: admin@demo.com
  API Key: sk_test_demo1234567890

Demo forms:
  Support Intake ID: clxxx...
  Product Feedback ID: clyyy...
```

**Save the form IDs** for testing!

### 5. Build Packages

```bash
# Build core package
cd packages/core
npm run build
cd ../..

# Build widget
cd packages/widget
npm run build
cd ../..
```

### 6. Start Development Server

```bash
npm run dev
```

This will start:
- Studio app at `http://localhost:3000`
- API endpoints at `http://localhost:3000/api/*`

## Testing the Platform

### Test 1: Homepage

Visit `http://localhost:3000`

You should see the AInForm homepage with:
- Feature cards
- Quick start code snippet
- Links to forms and demo

### Test 2: API Endpoints

Test the session endpoint:

```bash
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{"tenantId": "demo-tenant"}'
```

Expected response:

```json
{
  "sessionId": "sess_1234567890_abc123",
  "config": {
    "form": null,
    "branding": {},
    "triggers": {}
  }
}
```

Test with a form:

```bash
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{"tenantId": "demo-tenant", "formId": "YOUR_FORM_ID_FROM_SEED"}'
```

### Test 3: Streaming Completion

Save your session ID from the previous step, then:

```bash
curl -X POST http://localhost:3000/api/complete \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "YOUR_SESSION_ID",
    "input": "Hello, I need help with a refund"
  }'
```

You should see SSE stream output like:

```
event: chunk
data: {"text":"Hello"}

event: chunk
data: {"text":"!"}

event: done
data: {"finish":true}
```

### Test 4: Widget Demo Page

Visit `http://localhost:3000/demo`

You should see:
- A chat widget launcher in the bottom-right corner
- Sample content on the page
- Clicking the launcher opens the chat interface
- Type a message and see AI responses stream in real-time

### Test 5: Embed Widget on Custom HTML

Create a file `test.html`:

```html
<!DOCTYPE html>
<html>
<head>
  <title>AInForm Widget Test</title>
</head>
<body>
  <h1>My Website</h1>
  <p>This is a test page with the embedded widget.</p>

  <!-- Load widget -->
  <script src="http://localhost:3000/widget/ai-forms-widget.js"></script>

  <!-- Embed widget -->
  <ai-forms-widget
    api-url="http://localhost:3000/api"
    tenant="demo-tenant"
    theme="light"
    position="bottom-right"
    primary-color="#0ea5e9"
  ></ai-forms-widget>
</body>
</html>
```

Open in browser (use a local server or `open test.html`).

## Conversational Flow Test

Try this conversation to test slot filling:

1. **Open widget**, type: "I need help"
2. **AI asks for name**, type: "John Doe"
3. **AI asks for email**, type: "john@example.com"
4. **AI asks for issue type**, type: "Billing question"
5. **AI asks for description**, type: "I was charged twice for my subscription"
6. **AI summarizes** the issue

Check the database to see collected slots:

```bash
psql ainform -c "SELECT session_id, slots_json FROM conversations ORDER BY created_at DESC LIMIT 1;"
```

## View Analytics Events

```bash
curl "http://localhost:3000/api/events?tenantId=demo-tenant&limit=10"
```

## Troubleshooting

### Database Connection Error

Ensure PostgreSQL is running:

```bash
pg_isready
```

Check your `DATABASE_URL` in `.env`.

### Redis Connection Error

Ensure Redis is running:

```bash
redis-cli ping
# Should return: PONG
```

### OpenAI API Error

Verify your API key:

```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### Widget Not Loading

1. Check browser console for errors
2. Ensure widget was built: `ls packages/widget/dist/`
3. Check CORS settings in `.env`
4. Try hard refresh (Cmd+Shift+R or Ctrl+Shift+R)

### Streaming Not Working

1. Check browser network tab for SSE connection
2. Ensure you're using a modern browser (Chrome, Firefox, Safari, Edge)
3. Check server logs for errors

## Next Steps

Now that the MVP is running:

1. **Customize forms**: Edit seed data or create new forms via API
2. **Test moderation**: Send toxic content and see it blocked
3. **Try RAG**: Add documents and ask questions about them
4. **Explore slots**: Watch slot filling in conversations
5. **Monitor events**: Check analytics endpoints

## Production Deployment

See [OPERATIONS.md](./OPERATIONS.md) for deployment guides:

- Vercel (recommended for Studio)
- Docker
- Self-hosted with PM2

## Getting Help

- Check [README.md](./README.md) for architecture overview
- See [API.md](./API.md) for full API reference
- Review [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
- Open GitHub issues for bugs or questions
