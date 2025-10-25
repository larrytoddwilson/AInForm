import Redis from 'ioredis';

declare global {
  // eslint-disable-next-line no-var
  var redis: Redis | undefined;
}

export const redis =
  global.redis ||
  new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
  });

if (process.env.NODE_ENV !== 'production') {
  global.redis = redis;
}

// Helper functions for session management
export async function createSession(tenantId: string, formId?: string): Promise<string> {
  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const sessionData = JSON.stringify({
    tenantId,
    formId,
    createdAt: new Date().toISOString(),
  });

  // Store session with 24h TTL
  await redis.setex(`session:${sessionId}`, 86400, sessionData);

  return sessionId;
}

export async function getSession(sessionId: string): Promise<{
  tenantId: string;
  formId?: string;
  createdAt: string;
} | null> {
  const data = await redis.get(`session:${sessionId}`);
  if (!data) return null;

  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export async function updateSessionSlots(
  sessionId: string,
  slots: Record<string, any>
): Promise<void> {
  const slotsData = JSON.stringify(slots);
  await redis.setex(`slots:${sessionId}`, 86400, slotsData);
}

export async function getSessionSlots(sessionId: string): Promise<Record<string, any>> {
  const data = await redis.get(`slots:${sessionId}`);
  if (!data) return {};

  try {
    return JSON.parse(data);
  } catch {
    return {};
  }
}
