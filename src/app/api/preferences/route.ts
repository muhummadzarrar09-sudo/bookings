import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/preferences?userId=xxx → returns Record<string, string>
export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const preferences = await db.userPreference.findMany({
      where: { userId },
      select: { key: true, value: true },
    });

    const result: Record<string, string> = {};
    for (const pref of preferences) {
      result[pref.key] = pref.value;
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching preferences:', error);
    return NextResponse.json(
      { error: 'Failed to fetch preferences' },
      { status: 500 }
    );
  }
}

// PUT /api/preferences → upsert a preference (body: { userId, key, value })
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, key, value } = body;

    if (!userId || !key || value === undefined) {
      return NextResponse.json(
        { error: 'userId, key, and value are required' },
        { status: 400 }
      );
    }

    const preference = await db.userPreference.upsert({
      where: {
        userId_key: { userId, key },
      },
      update: { value },
      create: { userId, key, value },
    });

    return NextResponse.json(preference);
  } catch (error) {
    console.error('Error upserting preference:', error);
    return NextResponse.json(
      { error: 'Failed to upsert preference' },
      { status: 500 }
    );
  }
}
