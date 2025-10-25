import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/redis';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tenantId, formId } = body;

    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId is required' }, { status: 400 });
    }

    // Verify tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Get form if specified
    let form = null;
    if (formId) {
      form = await prisma.form.findFirst({
        where: {
          id: formId,
          tenantId,
        },
      });

      if (!form) {
        return NextResponse.json({ error: 'Form not found' }, { status: 404 });
      }
    }

    // Create session
    const sessionId = await createSession(tenantId, formId);

    // Create conversation record
    await prisma.conversation.create({
      data: {
        tenantId,
        formId,
        sessionId,
        status: 'active',
      },
    });

    // Return session config
    return NextResponse.json({
      sessionId,
      config: {
        form: form ? {
          id: form.id,
          name: form.name,
          schema: form.schemaJson,
          prompts: form.promptsJson,
        } : null,
        branding: form?.brandingJson || {},
        triggers: form?.triggersJson || {},
      },
    });
  } catch (error: any) {
    console.error('Session creation error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
