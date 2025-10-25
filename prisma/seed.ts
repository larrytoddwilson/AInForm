import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

// Hash function for API keys (simplified - use bcrypt in production)
function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { id: 'demo-tenant' },
    update: {},
    create: {
      id: 'demo-tenant',
      name: 'Demo Company',
      settings: {
        redaction: {
          enabled: true,
          patterns: ['email', 'phone'],
        },
        retention: {
          conversations: 90,
          events: 365,
        },
      },
    },
  });

  console.log('✓ Created tenant:', tenant.name);

  // Create demo user
  const user = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'admin@demo.com',
      name: 'Demo Admin',
      role: 'owner',
    },
  });

  console.log('✓ Created user:', user.email);

  // Create API key
  const apiKeyValue = 'sk_test_demo1234567890';
  const apiKey = await prisma.apiKey.upsert({
    where: { keyHash: hashApiKey(apiKeyValue) },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Demo API Key',
      keyHash: hashApiKey(apiKeyValue),
      keyPrefix: 'sk_test_demo',
    },
  });

  console.log('✓ Created API key:', apiKey.keyPrefix);
  console.log('  Full key (save this):', apiKeyValue);

  // Create example Support Intake form
  const supportForm = await prisma.form.create({
    data: {
      tenantId: tenant.id,
      name: 'Support Intake',
      status: 'published',
      schemaJson: {
        fields: [
          {
            id: 'name',
            type: 'text',
            label: 'Full Name',
            required: true,
            bindToSlot: 'name',
          },
          {
            id: 'email',
            type: 'email',
            label: 'Email Address',
            required: true,
            bindToSlot: 'email',
            constraints: {
              pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
            },
          },
          {
            id: 'issue_type',
            type: 'select',
            label: 'Issue Type',
            required: true,
            bindToSlot: 'issue_type',
            options: [],
            ai: {
              type: 'ai_choice_builder',
              prompt:
                'Based on the conversation so far, generate 4-6 clear, mutually exclusive issue type categories. Output as JSON array: [{value, label, reason}]',
            },
          },
          {
            id: 'description',
            type: 'textarea',
            label: 'Describe the issue',
            required: true,
            bindToSlot: 'description',
            ai: {
              type: 'ai_suggest',
              prompt:
                'Rewrite the user input as a clear, professional summary (≤80 words): {{description}}',
              trigger: 'onChange',
            },
          },
          {
            id: 'summary',
            type: 'textarea',
            label: 'AI Summary',
            readonly: true,
            ai: {
              type: 'ai_summarize',
              prompt:
                'Summarize the user\'s issue and likely cause based on: name={{name}}, email={{email}}, issue_type={{issue_type}}, description={{description}}. Output ≤100 words.',
              trigger: 'onSubmit',
            },
          },
        ],
        requiredSlots: ['name', 'email', 'issue_type', 'description'],
      },
      promptsJson: {
        system:
          'You are a helpful support assistant. Guide users to describe their issue clearly and collect required information (name, email, issue type, description). Be friendly and concise.',
        clarify:
          'I need a bit more information. Could you please provide your {{slot}}?',
        confirm: 'Just to confirm, your {{slot}} is "{{value}}". Is that correct?',
      },
      brandingJson: {
        theme: 'light',
        colors: {
          primary: '#0ea5e9',
          background: '#ffffff',
          text: '#1f2937',
        },
        font: 'Inter, system-ui, sans-serif',
        avatar: '🤖',
        persona: 'friendly and professional',
      },
      triggersJson: {
        proactive: {
          enabled: false, // disabled by default for demo
          timeOnPageMs: 30000,
          scrollPct: 50,
          message: 'Hi! Need help with something? I\'m here to assist.',
        },
      },
    },
  });

  console.log('✓ Created form:', supportForm.name, `(ID: ${supportForm.id})`);

  // Create a sample feedback form
  const feedbackForm = await prisma.form.create({
    data: {
      tenantId: tenant.id,
      name: 'Product Feedback',
      status: 'published',
      schemaJson: {
        fields: [
          {
            id: 'email',
            type: 'email',
            label: 'Email (optional)',
            required: false,
            bindToSlot: 'email',
          },
          {
            id: 'rating',
            type: 'select',
            label: 'How satisfied are you?',
            required: true,
            bindToSlot: 'rating',
            options: [
              { value: '5', label: 'Very Satisfied' },
              { value: '4', label: 'Satisfied' },
              { value: '3', label: 'Neutral' },
              { value: '2', label: 'Dissatisfied' },
              { value: '1', label: 'Very Dissatisfied' },
            ],
          },
          {
            id: 'feedback',
            type: 'textarea',
            label: 'What can we improve?',
            required: true,
            bindToSlot: 'feedback',
            ai: {
              type: 'ai_validate',
              prompt:
                'Check if this feedback is constructive and not spam: {{feedback}}. Output JSON: {valid: boolean, reason: string}',
            },
          },
        ],
        requiredSlots: ['rating', 'feedback'],
      },
      promptsJson: {
        system:
          'You are collecting product feedback. Thank users for their input and ask clarifying questions to get actionable insights.',
      },
      brandingJson: {
        theme: 'light',
        colors: {
          primary: '#8b5cf6',
          background: '#ffffff',
          text: '#1f2937',
        },
        font: 'Inter, system-ui, sans-serif',
      },
      triggersJson: {},
    },
  });

  console.log('✓ Created form:', feedbackForm.name, `(ID: ${feedbackForm.id})`);

  // Create sample knowledge source
  const knowledgeSource = await prisma.knowledgeSource.create({
    data: {
      tenantId: tenant.id,
      name: 'Help Center Articles',
      type: 'web',
      status: 'active',
      configJson: {
        urls: ['https://example.com/help'],
        crawlDepth: 2,
      },
    },
  });

  console.log('✓ Created knowledge source:', knowledgeSource.name);

  // Create sample document chunk (without embedding for now)
  await prisma.documentChunk.create({
    data: {
      tenantId: tenant.id,
      knowledgeId: knowledgeSource.id,
      docId: 'help-refund-policy',
      chunkIndex: 0,
      text: 'Refund Policy: We offer full refunds within 30 days of purchase for any reason. To request a refund, email support@example.com with your order number.',
      metadataJson: {
        url: 'https://example.com/help/refund-policy',
        title: 'Refund Policy',
      },
    },
  });

  console.log('✓ Created sample document chunk');

  console.log('\n✅ Seeding complete!');
  console.log('\nDemo credentials:');
  console.log('  Email: admin@demo.com');
  console.log('  API Key:', apiKeyValue);
  console.log('\nDemo forms:');
  console.log('  Support Intake ID:', supportForm.id);
  console.log('  Product Feedback ID:', feedbackForm.id);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
