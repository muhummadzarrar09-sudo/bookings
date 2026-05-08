import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
// HARDENED: ISSUE-3C — Import shared timezone helper
import { getTimezoneOffsetMs } from '@/lib/timezone'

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

    // HARDENED: ISSUE-3C — Fetch host timezone for correct slot time computation
    const hostUser = await db.user.findUnique({
      where: { id: userId },
      select: { timezone: true },
    })
    const hostTimezone = hostUser?.timezone || 'UTC'

    const duration = eventType.duration
    const bufferBefore = eventType.bufferBefore || 0 // HARDENED: ISSUE-3A
    const bufferAfter = eventType.bufferAfter || 0   // HARDENED: ISSUE-3A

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
        hostId: userId,  // FIXED: V3-BUG-1 — Query ALL host bookings, not just this event type
        status: { not: 'cancelled' },
        startTime: {
          gte: monthStart,
          lte: new Date(monthEnd.getTime() + 86400000),
        },
      },
      select: {
        startTime: true,
        endTime: true,
        eventTypeId: true, // AUDIT-FIX-2: Need eventTypeId to look up buffer settings
      },
    })

    // AUDIT-FIX-2: Fetch buffer settings for existing bookings' event types
    // so we can expand booking ranges by their buffer zones when checking overlap.
    const bookingEventTypeIds = [...new Set(existingBookings.map(b => b.eventTypeId))]
    const bookingEventTypes = await db.eventType.findMany({
      where: { id: { in: bookingEventTypeIds } },
      select: { id: true, bufferBefore: true, bufferAfter: true },
    })
    const batchETBufferMap = new Map(bookingEventTypes.map(et => [et.id, et]))

    // Build a set of booked time ranges for quick lookup, expanded by their buffer zones
    const bookedRanges = existingBookings.map((b) => {
      const bookingET = batchETBufferMap.get(b.eventTypeId)
      const bBufBefore = bookingET?.bufferBefore || 0
      const bBufAfter = bookingET?.bufferAfter || 0
      return {
        start: new Date(b.startTime).getTime() - bBufBefore * 60000,
        end: new Date(b.endTime).getTime() + bBufAfter * 60000,
      }
    })

    // FIXED: V3-BUG-2 — Fetch all schedule overrides for the month upfront
    const monthOverrides = await db.scheduleOverride.findMany({
      where: {
        userId,
        date: {
          gte: monthStart.toISOString().split('T')[0],
          lte: monthEnd.toISOString().split('T')[0],
        },
      },
    })

    // Index overrides by date for O(1) lookup inside the loop
    const overridesByDate = new Map<string, typeof monthOverrides>()
    for (const override of monthOverrides) {
      const existing = overridesByDate.get(override.date) ?? []
      existing.push(override)
      overridesByDate.set(override.date, existing)
    }

    // Iterate through each day of the month
    const results: DayAvailability[] = []
    // HARDENED: ISSUE-3C — Use UTC today to compare against UTC dates
    const todayUTC = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()))

    const currentDate = new Date(monthStart)
    while (currentDate <= monthEnd) {
      const dateStr = currentDate.toISOString().split('T')[0]
      const dayOfWeek = currentDate.getUTCDay()

      // FIXED: V3-BUG-2 — Check for full-day block override first
      const dayOverrides = overridesByDate.get(dateStr) ?? []
      const isFullDayBlock = dayOverrides.some(o => o.type === 'block' && o.startTime === null)
      if (isFullDayBlock) {
        results.push({ date: dateStr, hasSlots: false, slotCount: 0 })
        currentDate.setUTCDate(currentDate.getUTCDate() + 1)
        continue
      }

      // Skip past dates
      const isPast = currentDate < todayUTC // HARDENED: ISSUE-3C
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

      // FIXED: V3-BUG-2 — Use date-specific override hours if present, otherwise use regular availability
      const customHourOverrides = dayOverrides.filter(o => o.type === 'override' && o.startTime !== null && o.endTime !== null)
      const effectiveWindows = customHourOverrides.length > 0
        ? customHourOverrides.map(o => ({ startTime: o.startTime!, endTime: o.endTime! }))
        : dayAvailability.map(a => ({ startTime: a.startTime, endTime: a.endTime }))

      let availableCount = 0
      for (const window of effectiveWindows) {
        const [startHour, startMinute] = window.startTime.split(':').map(Number)
        const [endHour, endMinute] = window.endTime.split(':').map(Number)

        const windowStartMinutes = startHour * 60 + startMinute
        const windowEndMinutes = endHour * 60 + endMinute

        let currentMinutes = windowStartMinutes
        // HARDENED: ISSUE-3A — Account for bufferBefore in loop condition
        while (currentMinutes + bufferBefore + duration <= windowEndMinutes) {
          const actualSlotStart = currentMinutes + bufferBefore
          // HARDENED: ISSUE-3C — Build local datetime and convert via host timezone
          const slotLocalStr = `${dateStr}T${String(Math.floor(actualSlotStart/60)).padStart(2,'0')}:${String(actualSlotStart%60).padStart(2,'0')}:00`
          const offsetMs = getTimezoneOffsetMs(hostTimezone, new Date(slotLocalStr))
          const slotStartTime = new Date(new Date(slotLocalStr).getTime() - offsetMs)
          const slotStartMs = slotStartTime.getTime()

          const endMin = actualSlotStart + duration
          const slotEndLocalStr = `${dateStr}T${String(Math.floor(endMin/60)).padStart(2,'0')}:${String(endMin%60).padStart(2,'0')}:00`
          const endOffsetMs = getTimezoneOffsetMs(hostTimezone, new Date(slotEndLocalStr))
          const slotEndTime = new Date(new Date(slotEndLocalStr).getTime() - endOffsetMs)
          const slotEndMs = slotEndTime.getTime()

          const isBooked = bookedRanges.some(
            (range) => slotStartMs < range.end && slotEndMs > range.start
          )

          // HARDENED: ISSUE-3B — Enforce minNotice so past/too-soon slots don't appear available
          const minNoticeMs = (eventType.minNotice || 0) * 60 * 1000
          const isPastNotice = slotStartMs < Date.now() + minNoticeMs

          if (!isBooked && !isPastNotice) {
            availableCount++
          }

          // HARDENED: ISSUE-3A — Advance by full slot footprint
          currentMinutes += bufferBefore + duration + bufferAfter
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
