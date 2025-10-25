# Security

## Overview

AInForm implements defense-in-depth security controls to protect user data, prevent abuse, and maintain compliance.

## Authentication & Authorization

### Tenant Isolation

- **Database**: All queries scoped by `tenantId`
- **API Keys**: Unique per tenant; revocable via Studio
- **Sessions**: Anonymous sessions for widget; cannot access other tenants' data

### RBAC (Role-Based Access Control)

Roles per tenant:
- **Owner**: Full access; billing; user management
- **Admin**: Create/edit forms, prompts, knowledge sources
- **Analyst**: Read-only access to analytics and events

Enforced at API layer via middleware.

### API Key Management

- Format: `sk_live_<random>` (production), `sk_test_<random>` (test)
- Stored hashed (bcrypt) in database
- Rotate via Studio settings
- Automatic expiration warnings

## Data Protection

### Encryption

- **In Transit**: TLS 1.3 for all connections
- **At Rest**: PostgreSQL encryption for PII columns (configurable)
- **Secrets**: Environment variables; never logged or exposed in responses

### PII Redaction

Configurable patterns for:
- Email addresses
- Phone numbers
- SSNs
- Credit card numbers

Redaction occurs before:
- Sending to AI providers
- Logging to EventLog
- Displaying in Studio (masked view)

**Configuration** (per tenant):
```json
{
  "redaction": {
    "enabled": true,
    "patterns": ["email", "ssn", "phone"],
    "logOriginal": false
  }
}
```

### Data Retention

Configurable per tenant:
- `Conversation`: 90 days (default)
- `EventLog`: 1 year (default)
- Automatic purge jobs run nightly

## Content Safety

### Moderation

- **Input**: Pre-flight toxicity check via OpenAI Moderation API
- **Output**: Post-generation check for harmful content
- **Actions**: Block, warn, or log (configurable)

**Categories:**
- Hate speech
- Harassment
- Self-harm
- Sexual content
- Violence

### Abuse Prevention

- **Rate Limiting**: Per IP and per tenant; Redis-backed
- **CAPTCHA**: Optional for anonymous sessions
- **Anomaly Detection**: Flag unusual usage patterns

## Privacy

### Consent Management

Widget displays consent banner on first load (GDPR/CCPA compliance):
- Data collection purpose
- Opt-out mechanism
- Link to privacy policy

### No-Training Flag

Opt-out of AI provider training:
- OpenAI: `{"model": "gpt-4", "user": "no-train-<tenantId>"}`
- Anthropic: Included in commercial terms (no data retention)

Configurable per tenant in settings.

### Data Subject Rights

Support for:
- **Access**: Export all data for a session/user
- **Deletion**: Purge conversation and events
- **Portability**: JSON export of structured data

Via Studio or API (`DELETE /api/conversations/:id`).

## Network Security

### CORS

Strict allowlist for widget origins:
```
ALLOWED_ORIGINS=https://studio.local,https://*.customer.com
```

Configured via environment variable; validated on every request.

### CSRF Protection

- API routes use Next.js built-in CSRF tokens
- SSE endpoints verified via signed sessionId

### IP Allowlisting

Optional per-tenant IP restrictions for API calls (enterprise feature).

## Audit Logging

All sensitive actions logged to `EventLog`:
- Prompt template changes
- API key creation/revocation
- User role changes
- Moderation flags
- RAG document ingestion

**Log Format:**
```json
{
  "type": "audit.prompt_updated",
  "tenantId": "cuid",
  "userId": "cuid",
  "payload": {
    "formId": "cuid",
    "fieldId": "description",
    "oldPrompt": "...",
    "newPrompt": "..."
  },
  "createdAt": "2025-01-15T10:00:00Z"
}
```

Logs retained per retention policy; exportable for SIEM integration.

## Vulnerability Management

### Dependency Scanning

- Weekly automated scans via `npm audit`
- Renovate bot for dependency updates
- Security patches applied within 48 hours

### Penetration Testing

- Annual third-party pen test
- Bug bounty program (roadmap)

### Disclosure Policy

Security issues should be reported to: security@ainform.example.com

- Acknowledgment within 24 hours
- Fix timeline communicated within 72 hours
- CVE assignment for critical vulnerabilities

## Incident Response

1. **Detection**: Monitoring alerts for anomalies
2. **Containment**: Revoke compromised API keys; block IPs
3. **Investigation**: Audit log review; root cause analysis
4. **Remediation**: Patch vulnerabilities; rotate secrets
5. **Notification**: Affected tenants notified within 72 hours (GDPR)

Runbook: See [OPERATIONS.md](./OPERATIONS.md#incident-response)

## Compliance

### GDPR

- Data processing agreement available
- DPO contact: dpo@ainform.example.com
- DPIA checklist in repo

### CCPA

- "Do Not Sell" honored
- Deletion requests processed within 30 days

### SOC 2 Type II

- Roadmap item
- Third-party audit planned for Q3 2025

## Security Checklist (Deployment)

- [ ] TLS certificates valid and auto-renewing
- [ ] API keys rotated from defaults
- [ ] Database encryption enabled
- [ ] Redis password set (not default)
- [ ] CORS origins configured
- [ ] Rate limits tuned for expected traffic
- [ ] PII redaction patterns reviewed
- [ ] Audit logging enabled
- [ ] Monitoring alerts configured
- [ ] Incident response plan tested
