import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  const webhooks = await db.webhookEndpoint.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(webhooks);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, url, events, secret, active } = body;

    if (!userId || !url) {
      return NextResponse.json(
        { error: 'userId and url are required' },
        { status: 400 }
      );
    }

    const webhook = await db.webhookEndpoint.create({
      data: {
        userId,
        url,
        events: events ?? 'booking.created,booking.cancelled,booking.rescheduled',
        secret: secret ?? null,
        active: active ?? true,
      },
    });

    return NextResponse.json(webhook, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Failed to create webhook endpoint' },
      { status: 500 }
    );
  }
}
