# Operations Guide

## Deployment

### Prerequisites

- Node.js 20+
- PostgreSQL 14+ with `pgvector` extension
- Redis 6+
- OpenAI and/or Anthropic API keys

### Environment Variables

Create `apps/studio/.env`:

```bash
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/ainform
REDIS_URL=redis://localhost:6379

# AI Providers
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Security
ENCRYPTION_KEY=<32-byte-random-hex>
NEXTAUTH_SECRET=<random-secret>
NEXTAUTH_URL=https://studio.your-domain.com

# CORS
ALLOWED_ORIGINS=https://studio.your-domain.com,https://*.customer.com

# Data Residency
DATA_RESIDENCY=us  # or 'eu'
```

### Database Setup

```bash
# Install pgvector extension
psql -d ainform -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Run migrations
npm run db:migrate

# Seed initial data
npm run db:seed
```

### Build & Deploy

#### Vercel (Recommended for Studio)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd apps/studio
vercel --prod
```

Set environment variables in Vercel dashboard.

#### Docker

```bash
# Build images
docker build -t ainform-studio -f apps/studio/Dockerfile .

# Run
docker run -p 3000:3000 \
  -e DATABASE_URL=... \
  -e REDIS_URL=... \
  ainform-studio
```

#### Self-Hosted (PM2)

```bash
# Build
npm run build

# Start with PM2
pm2 start apps/studio/server.js --name ainform-studio
pm2 save
```

### Widget CDN

Serve `packages/widget/dist/ai-forms-widget.js` from CDN:

```bash
# Upload to S3, Cloudflare, etc.
aws s3 cp packages/widget/dist/ s3://your-bucket/widget/ --recursive
```

Configure CORS to allow embedding origins.

## Monitoring

### Health Checks

- **Studio**: `GET /api/health` → 200 OK
- **Database**: Connection pool status
- **Redis**: Ping command

### Metrics

Expose Prometheus metrics at `/api/metrics`:

```
# API requests
ainform_api_requests_total{method,path,status}

# AI completions
ainform_completions_total{provider,model}
ainform_completion_tokens{provider,model}

# Database
ainform_db_pool_size
ainform_db_query_duration_ms

# Redis
ainform_redis_ops_total{command}
```

### Logs

Structured JSON logs to stdout:

```json
{
  "level": "info",
  "timestamp": "2025-01-15T10:00:00Z",
  "tenantId": "cuid",
  "event": "completion.started",
  "provider": "openai",
  "model": "gpt-4-turbo"
}
```

Levels: `debug`, `info`, `warn`, `error`, `fatal`

Ship to Datadog, CloudWatch, or Loki.

### Alerts

Configure alerts for:

- **Error Rate**: >1% of requests returning 5xx
- **Latency**: p99 > 5s for completions
- **Database**: Connection pool exhaustion
- **Rate Limits**: >80% of tenant quota
- **Moderation**: Spike in flagged content

## Scaling

### Horizontal Scaling

Studio is stateless; scale behind load balancer:

```yaml
# Kubernetes example
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ainform-studio
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ainform-studio
  template:
    spec:
      containers:
      - name: studio
        image: ainform-studio:latest
        env:
          - name: DATABASE_URL
            valueFrom:
              secretKeyRef:
                name: ainform-secrets
                key: database-url
```

### Database Scaling

- **Read Replicas**: Point analytics queries to replica
- **Connection Pooling**: Use PgBouncer (max 100 connections)
- **Partitioning**: Partition `EventLog` by `createdAt` monthly

### Redis Scaling

- **Sentinel**: High availability
- **Cluster**: Horizontal sharding (if >10k req/s)

### Caching

- **Form Configs**: Cache in Redis (TTL 5m)
- **Embeddings**: Precompute and cache common queries
- **CDN**: Cache widget bundle with long TTL

## Backups

### Database

```bash
# Daily backup
pg_dump -Fc ainform > backups/ainform-$(date +%Y%m%d).dump

# Restore
pg_restore -d ainform backups/ainform-20250115.dump
```

Automate with cron; store backups in S3 with 30-day retention.

### Redis

Redis state is ephemeral (sessions, rate limits). No backup needed.

## Incident Response

### Runbook: API Errors Spike

1. **Check Metrics**: Identify affected endpoint
2. **Review Logs**: Filter by error level and timestamp
3. **Isolate Cause**:
   - Database slow query? Check `pg_stat_activity`
   - AI provider down? Test API keys manually
   - Rate limit hit? Check tenant quotas
4. **Mitigate**:
   - Scale horizontally if traffic spike
   - Failover to backup provider
   - Temporarily block abusive tenants
5. **Communicate**: Post status update; notify affected tenants
6. **Post-Mortem**: Document root cause and preventive measures

### Runbook: Data Breach

1. **Contain**: Revoke compromised API keys immediately
2. **Investigate**: Review audit logs; identify scope
3. **Notify**: Email affected tenants within 72 hours (GDPR)
4. **Remediate**: Patch vulnerability; rotate all secrets
5. **Report**: File incident report; notify authorities if required

## Maintenance

### Dependency Updates

```bash
# Check outdated packages
npm outdated

# Update (test first!)
npm update

# Security patches
npm audit fix
```

Run weekly; test in staging before production.

### Database Migrations

```bash
# Create migration
cd apps/studio
npx prisma migrate dev --name add_feature_column

# Apply to production
npx prisma migrate deploy
```

**Caution**: Test migrations on staging DB first; avoid downtime with zero-downtime patterns.

### Log Rotation

Rotate logs daily; compress and archive to S3:

```bash
# Logrotate config
/var/log/ainform/*.log {
  daily
  rotate 7
  compress
  delaycompress
  missingok
  notifempty
  create 0640 ainform ainform
}
```

## Cost Optimization

### AI Provider Costs

- **Model Selection**: Use cheaper models for simple tasks (e.g., `gpt-3.5-turbo` for validations)
- **Prompt Compression**: Remove redundant context
- **Caching**: Cache frequent completions (e.g., FAQ answers)

### Database Costs

- **Retention**: Purge old events and conversations per policy
- **Indexes**: Remove unused indexes
- **Query Optimization**: Use `EXPLAIN ANALYZE`; add indexes for slow queries

### Infrastructure Costs

- **Right-Size VMs**: Monitor CPU/memory; downsize if underutilized
- **Serverless**: Vercel/Lambda for bursty workloads
- **Reserved Instances**: AWS RI for predictable load

## Disaster Recovery

### RTO/RPO Targets

- **RTO** (Recovery Time Objective): 4 hours
- **RPO** (Recovery Point Objective): 1 hour (hourly DB snapshots)

### Backup Restoration Test

Quarterly drill:
1. Restore latest backup to staging
2. Verify data integrity
3. Run smoke tests
4. Document issues and time taken

### Multi-Region Failover

*Roadmap:* Active-passive setup with DB replication to secondary region.

## Support

### User Issues

- **Tier 1**: Email support@ainform.example.com
- **Tier 2**: Slack channel for enterprise customers
- **Tier 3**: On-call engineer (PagerDuty)

### SLA

- **Uptime**: 99.9% (excluding planned maintenance)
- **Planned Maintenance**: <2 hours/month, announced 48h in advance

## Security

See [SECURITY.md](./SECURITY.md) for details.

Key operational practices:
- Weekly `npm audit` scans
- Monthly review of access logs
- Quarterly pen test
- Annual SOC 2 audit (roadmap)
