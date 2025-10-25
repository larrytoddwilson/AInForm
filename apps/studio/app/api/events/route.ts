import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const formId = searchParams.get('formId');
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId is required' }, { status: 400 });
    }

    const where: any = { tenantId };
    if (type) where.type = type;
    if (formId) where.payload = { path: ['formId'], equals: formId };

    const events = await prisma.eventLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 1000),
      skip: offset,
    });

    const total = await prisma.eventLog.count({ where });

    return NextResponse.json({
      events,
      pagination: {
        total,
        offset,
        limit,
        hasMore: offset + events.length < total,
      },
    });
  } catch (error: any) {
    console.error('Events fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
