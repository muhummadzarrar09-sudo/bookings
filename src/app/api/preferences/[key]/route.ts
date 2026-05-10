import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/preferences/[key]?userId=xxx → returns the preference
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const preference = await db.userPreference.findUnique({
      where: { userId_key: { userId, key } },
    });

    if (!preference) {
      return NextResponse.json(
        { error: 'Preference not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(preference);
  } catch (error) {
    console.error('Error fetching preference:', error);
    return NextResponse.json(
      { error: 'Failed to fetch preference' },
      { status: 500 }
    );
  }
}

// DELETE /api/preferences/[key]?userId=xxx → deletes the preference
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const preference = await db.userPreference.findUnique({
      where: { userId_key: { userId, key } },
    });

    if (!preference) {
      return NextResponse.json(
        { error: 'Preference not found' },
        { status: 404 }
      );
    }

    await db.userPreference.delete({
      where: { userId_key: { userId, key } },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting preference:', error);
    return NextResponse.json(
      { error: 'Failed to delete preference' },
      { status: 500 }
    );
  }
}
