import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

interface TimeSlot {
  startTime: string
  endTime: string
  available: boolean
}

// HARDENED: ISSUE-1 — Import shared timezone helper (uses Intl.formatToParts, not fragile toLocaleString)
import { getTimezoneOffsetMs } from '@/lib/timezone'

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
    // FIXED: BUG-1 — Parse date explicitly as UTC to avoid local/UTC mismatch
    const [year, month, day] = dateStr.split('-').map(Number)
    const requestedDate = new Date(Date.UTC(year, month - 1, day))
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

    // FIXED: BUG-5 — Fetch host timezone for proper slot time conversion
    const hostUser = await db.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    })
    const hostTimezone = hostUser?.timezone || 'UTC'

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

      // FIXED: BUG-2 — Corrected loop condition: slot starts at currentMinutes + bufferBefore
      while (currentMinutes + bufferBefore + duration <= windowEndMinutes) {
        const actualSlotStart = currentMinutes + bufferBefore
        const slotStartHour = Math.floor(actualSlotStart / 60)
        const slotStartMin = actualSlotStart % 60
        const endMinutes = actualSlotStart + duration
        const slotEndHour = Math.floor(endMinutes / 60)
        const slotEndMin = endMinutes % 60

        // FIXED: BUG-5 — Build local datetime and convert via host timezone instead of setUTCHours
        const localStartStr = `${dateStr}T${String(slotStartHour).padStart(2,'0')}:${String(slotStartMin).padStart(2,'0')}:00`
        const localEndStr = `${dateStr}T${String(slotEndHour).padStart(2,'0')}:${String(slotEndMin).padStart(2,'0')}:00`
        const startOffsetMs = getTimezoneOffsetMs(hostTimezone, new Date(localStartStr))
        const endOffsetMs = getTimezoneOffsetMs(hostTimezone, new Date(localEndStr))
        const slotStartTime = new Date(new Date(localStartStr).getTime() - startOffsetMs)
        const slotEndTime = new Date(new Date(localEndStr).getTime() - endOffsetMs)

        slots.push({
          startTime: slotStartTime.toISOString(),
          endTime: slotEndTime.toISOString(),
          available: true,
        })

        // FIXED: BUG-2 — Advance by full slot footprint (bufferBefore + duration + bufferAfter)
        currentMinutes += bufferBefore + duration + bufferAfter
      }
    }

    // FIXED: BUG-3 — Server-side minNotice filter so direct API calls cannot bypass it
    const now = new Date()
    const minNoticeMs = (eventType.minNotice || 0) * 60 * 1000
    const filteredSlots = slots.filter(slot => {
      const slotStart = new Date(slot.startTime)
      return slotStart.getTime() >= now.getTime() + minNoticeMs
    })

    // Check existing bookings and exclude booked slots (including buffer time overlap)
    // HARDENED: ISSUE-2 — Explicit UTC day bounds, exclusive upper bound avoids 23:59:59 off-by-one
    const [y, m, d] = dateStr.split('-').map(Number)
    const dayStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0))
    const dayEnd = new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0))

    const existingBookings = await db.booking.findMany({
      where: {
        hostId: userId,
        status: { not: 'cancelled' },
        startTime: {
          gte: dayStart,
          lt: dayEnd, // HARDENED: ISSUE-2 — exclusive upper bound
        },
      },
      select: {
        startTime: true,
        endTime: true,
        eventTypeId: true,
      },
    })

    // AUDIT-FIX-1: Fetch buffer settings for existing bookings' event types
    // so we can expand booking ranges by their buffer zones when checking overlap.
    // Without this, a slot at 2:35pm appears "available" even when there's a
    // booking ending 2:30pm with bufferAfter=15 (blocking until 2:45pm).
    const bookingEventTypeIds = [...new Set(existingBookings.map(b => b.eventTypeId))]
    const bookingEventTypes = await db.eventType.findMany({
      where: { id: { in: bookingEventTypeIds } },
      select: { id: true, bufferBefore: true, bufferAfter: true },
    })
    const eventTypeBufferMap = new Map(bookingEventTypes.map(et => [et.id, et]))

    // Mark slots as unavailable if they overlap with existing bookings
    // A slot is unavailable if the slot's time range (including its buffer) overlaps
    // with any existing booking's time range (including its buffer)
    const bookedSlots = filteredSlots.map((slot) => {
      const slotStart = new Date(slot.startTime)
      const slotEnd = new Date(slot.endTime)

      // The effective occupied time for this slot includes buffer
      const effectiveSlotStart = new Date(slotStart.getTime() - bufferBefore * 60000)
      const effectiveSlotEnd = new Date(slotEnd.getTime() + bufferAfter * 60000)

      const isBooked = existingBookings.some((booking) => {
        const bookingStart = new Date(booking.startTime)
        const bookingEnd = new Date(booking.endTime)

        // AUDIT-FIX-1: Also expand the existing booking by its own buffer zones
        const bookingET = eventTypeBufferMap.get(booking.eventTypeId)
        const bookingBufBefore = bookingET?.bufferBefore || 0
        const bookingBufAfter = bookingET?.bufferAfter || 0
        const effectiveBookingStart = new Date(bookingStart.getTime() - bookingBufBefore * 60000)
        const effectiveBookingEnd = new Date(bookingEnd.getTime() + bookingBufAfter * 60000)

        // Check for overlap between the effective slot time and the effective booking time
        return effectiveSlotStart < effectiveBookingEnd && effectiveSlotEnd > effectiveBookingStart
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
