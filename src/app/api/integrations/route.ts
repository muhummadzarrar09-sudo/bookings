import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/integrations?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const integrations = await db.integration.findMany({
      where: { userId },
      include: {
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(integrations);
  } catch (error) {
    console.error('Error fetching integrations:', error); // FIXED: V6-H14 — add try/catch
    return NextResponse.json(
      { error: 'Failed to fetch integrations' },
      { status: 500 }
    );
  }
}

// POST /api/integrations — Connect an integration
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
  const { userId, provider, name, category, config, scopes } = body;

  if (!userId || !provider || !name || !category) {
    return NextResponse.json(
      { error: 'userId, provider, name, and category are required' },
      { status: 400 },
    );
  }

  // Check if already exists
  const existing = await db.integration.findUnique({
    where: { userId_provider: { userId, provider } },
  });

  if (existing) {
    const updated = await db.integration.update({
      where: { id: existing.id },
      data: {
        status: 'connected',
        connectedAt: new Date(),
        lastSyncAt: new Date(),
        error: null,
        config: config ? JSON.stringify(config) : existing.config,
        scopes: scopes ?? existing.scopes,
      },
    });

    await db.integrationLog.create({
      data: {
        integrationId: updated.id,
        userId,
        action: 'connected',
        message: `${name} connected successfully`,
        status: 'success',
      },
    });

    const result = await db.integration.findUnique({
      where: { id: updated.id },
      include: { logs: { orderBy: { createdAt: 'desc' }, take: 5 } },
    });

    return NextResponse.json(result);
  }

  const integration = await db.integration.create({
    data: {
      userId,
      provider,
      name,
      category,
      status: 'connected',
      connectedAt: new Date(),
      lastSyncAt: new Date(),
      config: config ? JSON.stringify(config) : null,
      scopes: scopes ?? null,
    },
  });

  await db.integrationLog.create({
    data: {
      integrationId: integration.id,
      userId,
      action: 'connected',
      message: `${name} connected successfully`,
      status: 'success',
    },
  });

  const result = await db.integration.findUnique({
    where: { id: integration.id },
    include: { logs: { orderBy: { createdAt: 'desc' }, take: 5 } },
  });

  return NextResponse.json(result);
  } catch (error) {
    console.error('Error creating integration:', error); // FIXED: V6-H13 — add try/catch
    return NextResponse.json(
      { error: 'Failed to create integration' },
      { status: 500 }
    );
  }
}
