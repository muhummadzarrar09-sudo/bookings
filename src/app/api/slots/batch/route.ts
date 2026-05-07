import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

interface DayAvailability {
  date: string
  hasSlots: boolean
  slotCount: number
}

// GET /api/slots/batch?eventTypeId=xxx&month=YYYY-MM&userId=yyy
// Returns available dates for an entire month in a single request
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const eventTypeId = searchParams.get('eventTypeId')
    const monthStr = searchParams.get('month')
    const userId = searchParams.get('userId')

    if (!eventTypeId || !monthStr || !userId) {
      return NextResponse.json(
        { error: 'eventTypeId, month (YYYY-MM), and userId query parameters are required' },
        { status: 400 }
      )
    }

    const monthRegex = /^\d{4}-\d{2}$/
    if (!monthRegex.test(monthStr)) {
      return NextResponse.json(
        { error: 'month must be in YYYY-MM format' },
        { status: 400 }
      )
    }

    const [year, month] = monthStr.split('-').map(Number)
    const monthStart = new Date(Date.UTC(year, month - 1, 1))
    const monthEnd = new Date(Date.UTC(year, month, 0))

    // Get event type
    const eventType = await db.eventType.findUnique({
      where: { id: eventTypeId },
    })

    if (!eventType) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    const duration = eventType.duration

    // Get all availability for this user
    const allAvailability = await db.availability.findMany({
      where: {
        userId,
        active: true,
      },
    })

    // Group availability by day of week for quick lookup
    const availabilityByDay = new Map<number, typeof allAvailability>()
    for (const avail of allAvailability) {
      const existing = availabilityByDay.get(avail.dayOfWeek) ?? []
      existing.push(avail)
      availabilityByDay.set(avail.dayOfWeek, existing)
    }

    // Get all existing bookings for the month in one query
    const existingBookings = await db.booking.findMany({
      where: {
        eventTypeId,
        hostId: userId,
        status: { not: 'cancelled' },
        startTime: {
          gte: monthStart,
          lte: new Date(monthEnd.getTime() + 86400000),
        },
      },
      select: {
        startTime: true,
        endTime: true,
      },
    })

    // Build a set of booked time ranges for quick lookup
    const bookedRanges = existingBookings.map((b) => ({
      start: new Date(b.startTime).getTime(),
      end: new Date(b.endTime).getTime(),
    }))

    // Iterate through each day of the month
    const results: DayAvailability[] = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const currentDate = new Date(monthStart)
    while (currentDate <= monthEnd) {
      const dateStr = currentDate.toISOString().split('T')[0]
      const dayOfWeek = currentDate.getUTCDay()

      // Skip past dates
      const isPast = currentDate < today
      if (isPast) {
        results.push({ date: dateStr, hasSlots: false, slotCount: 0 })
        currentDate.setUTCDate(currentDate.getUTCDate() + 1)
        continue
      }

      // Get availability for this day
      const dayAvailability = availabilityByDay.get(dayOfWeek) ?? []

      if (dayAvailability.length === 0) {
        results.push({ date: dateStr, hasSlots: false, slotCount: 0 })
        currentDate.setUTCDate(currentDate.getUTCDate() + 1)
        continue
      }

      // Generate slots and count available ones
      let availableCount = 0
      for (const window of dayAvailability) {
        const [startHour, startMinute] = window.startTime.split(':').map(Number)
        const [endHour, endMinute] = window.endTime.split(':').map(Number)

        const windowStartMinutes = startHour * 60 + startMinute
        const windowEndMinutes = endHour * 60 + endMinute

        let currentMinutes = windowStartMinutes
        while (currentMinutes + duration <= windowEndMinutes) {
          const slotStart = new Date(currentDate)
          slotStart.setUTCHours(Math.floor(currentMinutes / 60), currentMinutes % 60, 0, 0)

          const endMinutes = currentMinutes + duration
          const slotEnd = new Date(currentDate)
          slotEnd.setUTCHours(Math.floor(endMinutes / 60), endMinutes % 60, 0, 0)

          // Check if this slot overlaps with any booking
          const slotStartMs = slotStart.getTime()
          const slotEndMs = slotEnd.getTime()

          const isBooked = bookedRanges.some(
            (range) => slotStartMs < range.end && slotEndMs > range.start
          )

          if (!isBooked) {
            availableCount++
          }

          currentMinutes += duration
        }
      }

      results.push({
        date: dateStr,
        hasSlots: availableCount > 0,
        slotCount: availableCount,
      })

      currentDate.setUTCDate(currentDate.getUTCDate() + 1)
    }

    return NextResponse.json(results)
  } catch (error) {
    console.error('Error in batch slots API:', error)
    return NextResponse.json(
      { error: 'Failed to fetch batch slots' },
      { status: 500 }
    )
  }
}
