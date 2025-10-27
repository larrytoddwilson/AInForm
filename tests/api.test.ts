// API integration tests
// Note: These tests require environment variables to be set

import { describe, it, expect, beforeAll } from 'vitest';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

describe('Forms API', () => {
  let createdFormId: string;

  it('should create a new form', async () => {
    const response = await fetch(`${BASE_URL}/api/forms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Test Form',
        purpose: 'Testing purposes',
        config: {
          required_slots: [
            {
              name: 'test_field',
              type: 'string',
              description: 'A test field',
            },
          ],
          optional_slots: [],
        },
        tone: 'friendly',
      }),
    });

    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data.id).toBeDefined();
    expect(data.title).toBe('Test Form');

    createdFormId = data.id;
  });

  it('should fetch all forms', async () => {
    const response = await fetch(`${BASE_URL}/api/forms`);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
  });

  it('should fetch a single form by ID', async () => {
    if (!createdFormId) {
      console.warn('Skipping test: no form created');
      return;
    }

    const response = await fetch(`${BASE_URL}/api/forms?id=${createdFormId}`);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.id).toBe(createdFormId);
    expect(data.title).toBe('Test Form');
  });

  it('should handle missing required fields', async () => {
    const response = await fetch(`${BASE_URL}/api/forms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Incomplete Form',
        // Missing purpose and config
      }),
    });

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBeDefined();
  });
});

describe('Conversation API', () => {
  it('should require form_id', async () => {
    const response = await fetch(`${BASE_URL}/api/conversation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain('form_id');
  });
});

describe('Analytics API', () => {
  it('should return stats', async () => {
    const response = await fetch(`${BASE_URL}/api/analytics/stats`);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.total_starts).toBeDefined();
    expect(data.total_completions).toBeDefined();
    expect(data.completion_rate).toBeDefined();
  });

  it('should return time series data', async () => {
    const response = await fetch(`${BASE_URL}/api/analytics/timeseries?days=7`);
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
  });
});
