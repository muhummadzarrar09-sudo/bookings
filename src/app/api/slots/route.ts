import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

interface TimeSlot {
  startTime: string
  endTime: string
  available: boolean
}

// GET /api/slots?eventTypeId=xxx&date=YYYY-MM-DD&userId=yyy
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const eventTypeId = searchParams.get('eventTypeId')
    const dateStr = searchParams.get('date')
    const userId = searchParams.get('userId')

    if (!eventTypeId || !dateStr || !userId) {
      return NextResponse.json(
        { error: 'eventTypeId, date, and userId query parameters are required' },
        { status: 400 }
      )
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(dateStr)) {
      return NextResponse.json(
        { error: 'date must be in YYYY-MM-DD format' },
        { status: 400 }
      )
    }

    // Get event type to find duration
    const eventType = await db.eventType.findUnique({
      where: { id: eventTypeId },
    })

    if (!eventType) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    // Get the day of week for the requested date
    const requestedDate = new Date(dateStr + 'T00:00:00')
    const dayOfWeek = requestedDate.getUTCDay() // 0 = Sunday, 1 = Monday, ...

    // Get user's availability for that day of week
    const availability = await db.availability.findMany({
      where: {
        userId,
        dayOfWeek,
        active: true,
      },
    })

    if (availability.length === 0) {
      return NextResponse.json([])
    }

    const duration = eventType.duration

    // Generate time slots within availability windows
    const slots: TimeSlot[] = []

    for (const window of availability) {
      const [startHour, startMinute] = window.startTime.split(':').map(Number)
      const [endHour, endMinute] = window.endTime.split(':').map(Number)

      const windowStartMinutes = startHour * 60 + startMinute
      const windowEndMinutes = endHour * 60 + endMinute

      // Generate slots in increments of the event duration
      let currentMinutes = windowStartMinutes

      while (currentMinutes + duration <= windowEndMinutes) {
        const slotStartHour = Math.floor(currentMinutes / 60)
        const slotStartMin = currentMinutes % 60
        const endMinutes = currentMinutes + duration
        const slotEndHour = Math.floor(endMinutes / 60)
        const slotEndMin = endMinutes % 60

        const slotStartTime = new Date(dateStr + 'T00:00:00')
        slotStartTime.setUTCHours(slotStartHour, slotStartMin, 0, 0)

        const slotEndTime = new Date(dateStr + 'T00:00:00')
        slotEndTime.setUTCHours(slotEndHour, slotEndMin, 0, 0)

        slots.push({
          startTime: slotStartTime.toISOString(),
          endTime: slotEndTime.toISOString(),
          available: true,
        })

        currentMinutes += duration
      }
    }

    // Check existing bookings and exclude booked slots
    const dayStart = new Date(dateStr + 'T00:00:00')
    const dayEnd = new Date(dateStr + 'T23:59:59')

    const existingBookings = await db.booking.findMany({
      where: {
        eventTypeId,
        hostId: userId,
        status: { not: 'cancelled' },
        startTime: {
          gte: dayStart,
          lte: dayEnd,
        },
      },
      select: {
        startTime: true,
        endTime: true,
      },
    })

    // Mark slots as unavailable if they overlap with existing bookings
    const bookedSlots = slots.map((slot) => {
      const slotStart = new Date(slot.startTime)
      const slotEnd = new Date(slot.endTime)

      const isBooked = existingBookings.some((booking) => {
        const bookingStart = new Date(booking.startTime)
        const bookingEnd = new Date(booking.endTime)

        // Check for overlap
        return slotStart < bookingEnd && slotEnd > bookingStart
      })

      return {
        ...slot,
        available: !isBooked,
      }
    })

    return NextResponse.json(bookedSlots)
  } catch (error) {
    console.error('Error fetching slots:', error)
    return NextResponse.json(
      { error: 'Failed to fetch available slots' },
      { status: 500 }
    )
  }
}
