import { NextResponse } from 'next/server';
import { z } from 'zod'; // SEC: ISSUE-3
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const startTime = searchParams.get('startTime');
    const endTime = searchParams.get('endTime');

    const conflictQuerySchema = z.object({ // SEC: ISSUE-3
      userId: z.string().min(1),
      startTime: z.string().datetime(),
      endTime: z.string().datetime(),
    }).refine(
      (data) => new Date(data.endTime) > new Date(data.startTime),
      { message: 'endTime must be after startTime', path: ['endTime'] }
    );

    const parseResult = conflictQuerySchema.safeParse({ userId, startTime, endTime });
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid parameters', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      ); // SEC: ISSUE-3
    }
    const { userId: validUserId, startTime: validStart, endTime: validEnd } = parseResult.data;
    const start = new Date(validStart); // SEC: ISSUE-3 — safe to construct after Zod validation
    const end = new Date(validEnd);

    // Find bookings that overlap with the requested time range
    const conflictingBookings = await db.booking.findMany({
      where: {
        hostId: validUserId, // SEC: ISSUE-3 — use validated userId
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
