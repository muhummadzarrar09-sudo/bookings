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

    // Check for schedule overrides (block entire day)
    const dayOverride = await db.scheduleOverride.findFirst({
      where: {
        userId,
        date: dateStr,
        type: 'block',
        startTime: null, // full day block
      },
    })

    if (dayOverride) {
      return NextResponse.json([])
    }

    // Get event type to find duration and buffer times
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

    // Get date-specific overrides (custom hours for this date)
    const dateOverrides = await db.scheduleOverride.findMany({
      where: {
        userId,
        date: dateStr,
        type: 'override',
        startTime: { not: null },
        endTime: { not: null },
      },
    })

    // If there are date overrides, use those instead of regular availability
    const effectiveAvailability = dateOverrides.length > 0
      ? dateOverrides.map(o => ({
          startTime: o.startTime!,
          endTime: o.endTime!,
        }))
      : availability.map(a => ({
          startTime: a.startTime,
          endTime: a.endTime,
        }))

    const duration = eventType.duration
    const bufferBefore = eventType.bufferBefore || 0
    const bufferAfter = eventType.bufferAfter || 0

    // Generate time slots within availability windows
    const slots: TimeSlot[] = []

    for (const window of effectiveAvailability) {
      const [startHour, startMinute] = window.startTime.split(':').map(Number)
      const [endHour, endMinute] = window.endTime.split(':').map(Number)

      const windowStartMinutes = startHour * 60 + startMinute
      const windowEndMinutes = endHour * 60 + endMinute

      // Generate slots in increments of the event duration
      // Each slot occupies: bufferBefore + duration + bufferAfter minutes
      let currentMinutes = windowStartMinutes

      while (currentMinutes + duration + bufferAfter <= windowEndMinutes) {
        const actualSlotStart = currentMinutes + bufferBefore
        const slotStartHour = Math.floor(actualSlotStart / 60)
        const slotStartMin = actualSlotStart % 60
        const endMinutes = actualSlotStart + duration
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

    // Check existing bookings and exclude booked slots (including buffer time overlap)
    const dayStart = new Date(dateStr + 'T00:00:00')
    const dayEnd = new Date(dateStr + 'T23:59:59')

    const existingBookings = await db.booking.findMany({
      where: {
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
        eventTypeId: true,
      },
    })

    // Mark slots as unavailable if they overlap with existing bookings
    // A slot is unavailable if the slot's time range (including its buffer) overlaps
    // with any existing booking's time range (including its buffer)
    const bookedSlots = slots.map((slot) => {
      const slotStart = new Date(slot.startTime)
      const slotEnd = new Date(slot.endTime)

      // The effective occupied time for this slot includes buffer
      const effectiveSlotStart = new Date(slotStart.getTime() - bufferBefore * 60000)
      const effectiveSlotEnd = new Date(slotEnd.getTime() + bufferAfter * 60000)

      const isBooked = existingBookings.some((booking) => {
        const bookingStart = new Date(booking.startTime)
        const bookingEnd = new Date(booking.endTime)

        // Check for overlap between the effective slot time and the booking time
        return effectiveSlotStart < bookingEnd && effectiveSlotEnd > bookingStart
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
