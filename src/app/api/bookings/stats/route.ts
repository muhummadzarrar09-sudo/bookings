import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/bookings/stats?userId=xxx&period=30d
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const period = searchParams.get('period') || '30d';

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Calculate date range based on period
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
        startDate = new Date(0); // epoch
        break;
      case '30d':
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }

    // Fetch bookings for the period
    const bookings = await db.booking.findMany({
      where: {
        hostId: userId,
        startTime: { gte: startDate },
      },
      include: {
        eventType: {
          select: { id: true, title: true, duration: true },
        },
      },
    });

    // Compute stats
    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed').length;
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled').length;
    const pendingBookings = bookings.filter(b => b.status === 'pending').length;

    // Total minutes booked (for confirmed + pending, based on event duration)
    let totalMinutesBooked = 0;
    for (const booking of bookings) {
      if (booking.status === 'confirmed' || booking.status === 'pending') {
        const durationMs = new Date(booking.endTime).getTime() - new Date(booking.startTime).getTime();
        totalMinutesBooked += Math.round(durationMs / (1000 * 60));
      }
    }

    // Average duration (in minutes) for confirmed + pending
    const activeBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'pending');
    const averageDuration = activeBookings.length > 0
      ? Math.round(totalMinutesBooked / activeBookings.length)
      : 0;

    // Bookings by day of week
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const bookingsByDay: Record<string, number> = {};
    for (const day of dayNames) {
      bookingsByDay[day] = 0;
    }
    for (const booking of bookings) {
      const dayIndex = new Date(booking.startTime).getDay();
      bookingsByDay[dayNames[dayIndex]]++;
    }

    // Bookings by hour
    const bookingsByHour: Record<string, number> = {};
    for (let h = 0; h < 24; h++) {
      bookingsByHour[String(h)] = 0;
    }
    for (const booking of bookings) {
      const hour = new Date(booking.startTime).getHours();
      bookingsByHour[String(hour)]++;
    }

    // Top event type
    const eventTypeCounts: Record<string, { id: string; title: string; count: number }> = {};
    for (const booking of bookings) {
      const etId = booking.eventTypeId;
      if (!eventTypeCounts[etId]) {
        eventTypeCounts[etId] = {
          id: etId,
          title: booking.eventType?.title || 'Unknown',
          count: 0,
        };
      }
      eventTypeCounts[etId].count++;
    }
    const topEventType = Object.values(eventTypeCounts).length > 0
      ? Object.values(eventTypeCounts).sort((a, b) => b.count - a.count)[0]
      : null;

    // Confirmation rate
    const confirmationRate = totalBookings > 0
      ? Math.round((confirmedBookings / totalBookings) * 100)
      : 0;

    const stats = {
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      pendingBookings,
      averageDuration,
      totalMinutesBooked,
      bookingsByDay,
      bookingsByHour,
      topEventType,
      confirmationRate,
      period: {
        start: startDate.toISOString(),
        end: now.toISOString(),
      },
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error computing booking stats:', error);
    return NextResponse.json(
      { error: 'Failed to compute booking stats' },
      { status: 500 }
    );
  }
}
