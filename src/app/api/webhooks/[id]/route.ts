import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { url, events, secret, active } = body;

    const existing = await db.webhookEndpoint.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Webhook endpoint not found' },
        { status: 404 }
      );
    }

    const data: Record<string, unknown> = {};
    if (url !== undefined) data.url = url;
    if (events !== undefined) data.events = events;
    if (secret !== undefined) data.secret = secret;
    if (active !== undefined) data.active = active;

    const webhook = await db.webhookEndpoint.update({
      where: { id },
      data,
    });

    return NextResponse.json(webhook);
  } catch {
    return NextResponse.json(
      { error: 'Failed to update webhook endpoint' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.webhookEndpoint.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Webhook endpoint not found' },
        { status: 404 }
      );
    }

    await db.webhookEndpoint.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete webhook endpoint' },
      { status: 500 }
    );
  }
}
