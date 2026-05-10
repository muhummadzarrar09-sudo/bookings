import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/integrations/[id]/sync — Trigger manual sync
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const integration = await db.integration.findUnique({ where: { id } });
    if (!integration) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    const requesterId = request.nextUrl.searchParams.get('userId');
    if (!requesterId || integration.userId !== requesterId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (integration.status !== 'connected') {
      return NextResponse.json(
        { error: 'Integration is not connected' },
        { status: 400 },
      );
    }

    const now = new Date();
    await db.integration.update({
      where: { id },
      data: { lastSyncAt: now },
    });

    await db.integrationLog.create({
      data: {
        integrationId: id,
        userId: integration.userId,
        action: 'synced',
        message: `Manual sync completed for ${integration.name}`,
        status: 'success',
      },
    });

    const result = await db.integration.findUnique({
      where: { id },
      include: { logs: { orderBy: { createdAt: 'desc' }, take: 5 } },
    });

    return NextResponse.json({
      success: true,
      message: `Sync completed for ${integration.name}`,
      syncedAt: now.toISOString(),
      integration: result,
    });
  } catch (error) {
    console.error('Error syncing integration:', error);
    return NextResponse.json({ error: 'Failed to sync integration' }, { status: 500 });
  }
}
