import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/integrations/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const integration = await db.integration.findUnique({
    where: { id },
    include: {
      logs: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });

  if (!integration) {
    return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
  }

  const requesterId = request.nextUrl.searchParams.get('userId');
  if (!requesterId || integration.userId !== requesterId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json(integration);
}

// PATCH /api/integrations/[id] — Update integration config or disconnect
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await request.json();

  const integration = await db.integration.findUnique({ where: { id } });
  if (!integration) {
    return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
  }

  // SEC: ISSUE-5 — Verify caller owns this resource
  // TODO: Replace with session-based auth once NextAuth is configured
  if (!body.userId || integration.userId !== body.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const updateData: Record<string, unknown> = {};

  if (body.status !== undefined) {
    updateData.status = body.status;
    if (body.status === 'disconnected') {
      updateData.connectedAt = null;
      updateData.lastSyncAt = null;
      updateData.error = null;
    }
  }

  if (body.config !== undefined) {
    updateData.config = JSON.stringify(body.config);
  }

  if (body.syncEnabled !== undefined) {
    updateData.syncEnabled = body.syncEnabled;
  }

  if (body.error !== undefined) {
    updateData.error = body.error;
  }

  const updated = await db.integration.update({
    where: { id },
    data: updateData,
  });

  // Log the action
  const logAction = body.status === 'disconnected' ? 'disconnected' : 'config_updated';
  const logMessage = body.status === 'disconnected'
    ? `${integration.name} disconnected`
    : `${integration.name} configuration updated`;

  await db.integrationLog.create({
    data: {
      integrationId: id,
      userId: integration.userId,
      action: logAction,
      message: logMessage,
      status: 'success',
    },
  });

  const result = await db.integration.findUnique({
    where: { id },
    include: { logs: { orderBy: { createdAt: 'desc' }, take: 5 } },
  });

  return NextResponse.json(result);
}

// DELETE /api/integrations/[id] — Remove integration entirely
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const integration = await db.integration.findUnique({ where: { id } });
  if (!integration) {
    return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
  }

  // SEC: ISSUE-5 — Verify caller owns this resource
  // TODO: Replace with session-based auth once NextAuth is configured
  const requesterId = request.nextUrl.searchParams.get('userId');
  if (!requesterId || integration.userId !== requesterId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Delete logs first
  await db.integrationLog.deleteMany({ where: { integrationId: id } });

  // Delete integration
  await db.integration.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
