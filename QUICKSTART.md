# Quick Start Guide

Get AInForm running in **3 simple ways**, from easiest to most advanced:

---

## ⚡ Option 1: Standalone HTML Demo (No Installation)

**Best for:** Seeing the UI/UX immediately without any setup.

### Steps:

1. **Download** `demo-standalone.html` from this repository
2. **Open it** in your web browser (double-click or right-click → Open With → Browser)
3. **Done!** Interact with:
   - AI chat widget in bottom-right
   - Smart form with AI suggestions
   - Conversational slot filling

**Note:** This is a mock demo - responses are simulated locally, not from real AI.

---

## 🐳 Option 2: Docker One-Command Setup (Recommended)

**Best for:** Running the full platform with real AI in minutes.

### Prerequisites:

- [Docker Desktop](https://www.docker.com/products/docker-desktop) installed
- OpenAI API key ([get one here](https://platform.openai.com/api-keys))

### Steps:

#### 1. Clone the Repository

```bash
git clone <repo-url>
cd AInForm
```

#### 2. Set Your API Key

Create `.env` file:

```bash
cp .env.docker .env
```

Edit `.env` and add your OpenAI key:

```bash
OPENAI_API_KEY=sk-your-actual-key-here
```

#### 3. Start Everything

```bash
docker-compose up
```

This single command will:
- ✅ Start PostgreSQL with pgvector
- ✅ Start Redis
- ✅ Build the application
- ✅ Run database migrations
- ✅ Seed demo data
- ✅ Start the web app

#### 4. Open Your Browser

Visit: **http://localhost:3000**

#### 5. Try the Demo

- Click **"Try Demo"** to see the chat widget
- Or visit **http://localhost:3000/demo** directly
- Chat with the AI assistant - it's using real OpenAI!

### Stopping

```bash
docker-compose down
```

### Clean Restart

```bash
docker-compose down -v  # Remove volumes
docker-compose up --build  # Rebuild and start
```

---

## 🛠️ Option 3: Manual Installation (Full Control)

**Best for:** Developers who want to modify the code.

### Prerequisites:

- Node.js 20+
- PostgreSQL 14+ with pgvector
- Redis 6+
- OpenAI API key

### Steps:

#### 1. Install Dependencies

```bash
npm install
```

#### 2. Set Up Database

```sql
-- Connect to PostgreSQL
psql postgres

-- Create database
CREATE DATABASE ainform;

-- Connect to it
\c ainform

-- Install pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
```

#### 3. Configure Environment

Create `apps/studio/.env`:

```bash
DATABASE_URL=postgresql://localhost:5432/ainform
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=sk-your-key-here
ANTHROPIC_API_KEY=sk-ant-your-key-here  # optional
ENCRYPTION_KEY=$(openssl rand -hex 32)
NEXTAUTH_SECRET=$(openssl rand -hex 32)
NEXTAUTH_URL=http://localhost:3000
ALLOWED_ORIGINS=http://localhost:3000
DATA_RESIDENCY=us
NODE_ENV=development
```

#### 4. Initialize Database

```bash
npm run db:push    # Create tables
npm run db:seed    # Add demo data
```

#### 5. Build Packages

```bash
cd packages/core
npm run build
cd ../widget
npm run build
cd ../..
```

#### 6. Start Development Server

```bash
npm run dev
```

#### 7. Open Browser

Visit: **http://localhost:3000**

See **DEMO.md** for detailed testing instructions.

---

## 🎯 What to Try

Once you have AInForm running:

### 1. **Chat Widget Test**
- Visit `/demo`
- Click the chat bubble (💬) in bottom-right
- Try this conversation:
  ```
  You: "I need help"
  AI: "Sure! What's your name?"
  You: "John Doe"
  AI: "What's your email?"
  You: "john@example.com"
  ... continues collecting info
  ```

### 2. **API Test**

Create a session:
```bash
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{"tenantId": "demo-tenant"}'
```

### 3. **View Forms**

Visit: http://localhost:3000/api/forms?tenantId=demo-tenant

### 4. **Check Events**

Visit: http://localhost:3000/api/events?tenantId=demo-tenant&limit=10

---

## 🐛 Troubleshooting

### Docker Issues

**Problem:** "Cannot connect to Docker daemon"
```bash
# Solution: Start Docker Desktop
open -a Docker  # macOS
# or start Docker Desktop from Applications
```

**Problem:** "Port 3000 already in use"
```bash
# Solution: Stop other services or change port
docker-compose down
# Edit docker-compose.yml, change "3000:3000" to "8080:3000"
docker-compose up
# Now visit http://localhost:8080
```

**Problem:** "Out of disk space"
```bash
# Solution: Clean Docker
docker system prune -a --volumes
```

### Database Issues

**Problem:** "Connection refused" (Manual setup)
```bash
# Check PostgreSQL is running
pg_isready

# Start it if needed (macOS with Homebrew)
brew services start postgresql@14
```

**Problem:** "Extension vector does not exist"
```bash
# Install pgvector
psql ainform -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

### API Key Issues

**Problem:** "No AI provider configured"
```bash
# Check your .env file has valid key
cat apps/studio/.env | grep OPENAI_API_KEY

# Test key validity
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

---

## 📚 Next Steps

### Learn More

- **DEMO.md** - Detailed testing guide
- **API.md** - Complete API reference
- **ARCHITECTURE.md** - System design
- **SECURITY.md** - Security best practices

### Customize

- **Edit forms:** Modify `prisma/seed.ts` and re-run `npm run db:seed`
- **Change branding:** Update widget colors in demo pages
- **Add fields:** Edit form schemas via API

### Deploy to Production

- **Vercel:** See OPERATIONS.md
- **AWS/GCP:** Use the Dockerfile
- **Self-hosted:** Use PM2 or systemd

---

## 🆘 Getting Help

- **GitHub Issues:** Report bugs or request features
- **Documentation:** Check the 6 .md files in the repo
- **Email:** support@your-domain.com (update this)

---

## 🎉 Success Checklist

After setup, you should be able to:

- [ ] Visit http://localhost:3000 and see the homepage
- [ ] Open the chat widget and get AI responses
- [ ] See streaming text appear in real-time
- [ ] Submit a form and see AI suggestions
- [ ] View analytics events via API

**All working?** Congratulations! 🎊 You now have a fully functional AI-powered forms platform!

---

## ⏱️ Quick Reference

| Task | Command |
|------|---------|
| Start (Docker) | `docker-compose up` |
| Stop (Docker) | `docker-compose down` |
| Start (Manual) | `npm run dev` |
| Build packages | `npm run build` |
| Reset database | `npm run db:push && npm run db:seed` |
| View logs | `docker-compose logs -f studio` |
| Check health | `curl http://localhost:3000/api/health` |

---

**Ready?** Pick an option above and get started! 🚀
