import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');

    if (!userId || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Missing required parameters: userId, startTime, endTime' },
        { status: 400 }
      );
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    // Find bookings that overlap with the requested time range
    const conflictingBookings = await db.booking.findMany({
      where: {
        hostId: userId,
        status: { in: ['confirmed', 'pending'] },
        // A booking conflicts if: existingStart < newEnd AND existingEnd > newStart
        startTime: { lt: end },
        endTime: { gt: start },
      },
      include: {
        eventType: {
          select: { title: true, duration: true, color: true },
        },
      },
    });

    return NextResponse.json({
      hasConflict: conflictingBookings.length > 0,
      conflictingBookings,
    });
  } catch (error) {
    console.error('Error checking booking conflicts:', error);
    return NextResponse.json(
      { error: 'Failed to check conflicts' },
      { status: 500 }
    );
  }
}
