import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tenantId, name, schemaJson, promptsJson, brandingJson, triggersJson } = body;

    if (!tenantId || !name) {
      return NextResponse.json(
        { error: 'tenantId and name are required' },
        { status: 400 }
      );
    }

    // Create form
    const form = await prisma.form.create({
      data: {
        tenantId,
        name,
        schemaJson: schemaJson || {},
        promptsJson: promptsJson || {},
        brandingJson: brandingJson || {},
        triggersJson: triggersJson || {},
        status: 'draft',
      },
    });

    return NextResponse.json(form);
  } catch (error: any) {
    console.error('Form creation error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const tenantId = searchParams.get('tenantId');

    if (id) {
      // Get single form
      const form = await prisma.form.findUnique({
        where: { id },
      });

      if (!form) {
        return NextResponse.json({ error: 'Form not found' }, { status: 404 });
      }

      return NextResponse.json(form);
    } else if (tenantId) {
      // List forms for tenant
      const forms = await prisma.form.findMany({
        where: { tenantId },
        orderBy: { updatedAt: 'desc' },
      });

      return NextResponse.json({ forms });
    } else {
      return NextResponse.json(
        { error: 'id or tenantId parameter required' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Form fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
