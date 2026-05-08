import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
// TODO: AUTH — Wire requireAuth() before production; currently disabled for demo
// import { requireAuth } from '@/lib/auth-guard'
import { z } from 'zod'

// HARDENED: ISSUE-4 — Zod schema for booking creation validation
const createBookingSchema = z.object({
  eventTypeId: z.string().min(1),
  hostId: z.string().min(1),
  inviteeName: z.string().min(1).max(200),
  inviteeEmail: z.string().email().max(320),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  timezone: z.string().min(1).max(100).refine(
    (tz) => {
      try { Intl.DateTimeFormat(undefined, { timeZone: tz }); return true }
      catch { return false }
    },
    { message: 'Invalid IANA timezone' }
  ),
  notes: z.string().max(5000).optional().nullable(),
  answers: z.array(z.object({
    questionId: z.string().min(1),
    answer: z.string().max(2000),
  })).optional(),
}).refine( // FIXED: V4-BUG-1 — Reject bookings where end is not after start
  (data) => new Date(data.endTime) > new Date(data.startTime),
  { message: 'endTime must be after startTime', path: ['endTime'] }
)

// GET /api/bookings?hostId=xxx&status=confirmed&eventTypeId=yyy&dateFrom=2024-01-01&dateTo=2024-12-31
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const hostId = searchParams.get('hostId')
    const status = searchParams.get('status')
    const eventTypeId = searchParams.get('eventTypeId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    if (!hostId) {
      return NextResponse.json(
        { error: 'hostId query parameter is required' },
        { status: 400 }
      )
    }

    const where: Record<string, unknown> = { hostId }

    if (status) {
      where.status = status
    }

    if (eventTypeId) {
      where.eventTypeId = eventTypeId
    }

    if (dateFrom || dateTo) {
      where.startTime = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      }
    }

    const bookings = await db.booking.findMany({
      where,
      include: {
        eventType: {
          select: {
            id: true,
            title: true,
            slug: true,
            duration: true,
            color: true,
            location: true,
          },
        },
      },
      orderBy: { startTime: 'asc' },
    })

    return NextResponse.json(bookings)
  } catch (error) {
    console.error('Error fetching bookings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    )
  }
}

// POST /api/bookings
export async function POST(request: NextRequest) {
  try {
    // TODO: AUTH — const authResult = await requireAuth(); if (authResult instanceof NextResponse) return authResult;
    const body = await request.json()

    // HARDENED: ISSUE-4 — Validate and sanitize all inputs before touching the database
    const parseResult = createBookingSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      )
    }
    const { eventTypeId, hostId, inviteeName, inviteeEmail, startTime, endTime, timezone, notes, answers } = parseResult.data

    // Verify event type exists
    const eventType = await db.eventType.findUnique({
      where: { id: eventTypeId },
    })

    if (!eventType) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    // Verify host exists
    const host = await db.user.findUnique({
      where: { id: hostId },
    })

    if (!host) {
      return NextResponse.json(
        { error: 'Host user not found' },
        { status: 404 }
      )
    }

    // Create booking with optional answers in a transaction
    const booking = await db.$transaction(async (tx) => {
      // FIXED: BUG-4 — Conflict check inside the transaction to prevent double-booking
      // FIXED: V3-BUG-3 — Expand conflict window by buffer times so bookings cannot land inside buffer zones
      const bufferBefore = eventType.bufferBefore || 0
      const bufferAfter = eventType.bufferAfter || 0
      const newStart = new Date(startTime)
      const newEnd = new Date(endTime)

      const conflict = await tx.booking.findFirst({
        where: {
          hostId,
          status: { in: ['confirmed', 'pending'] },
          // Existing booking conflicts if it overlaps with the new slot INCLUDING buffer zones.
          // An existing booking at [existingStart, existingEnd] conflicts if:
          //   existingStart < (newEnd + bufferAfter) AND existingEnd > (newStart - bufferBefore)
          startTime: { lt: new Date(newEnd.getTime() + bufferAfter * 60000) },
          endTime: { gt: new Date(newStart.getTime() - bufferBefore * 60000) },
        },
      })

      if (conflict) {
        throw new Error('SLOT_TAKEN')
      }

      // FIXED: V4-BUG-2 — Also check if new booking lands inside any existing booking's buffer zone
      const nearbyBookings = await tx.booking.findMany({
        where: {
          hostId,
          status: { in: ['confirmed', 'pending'] },
          // Fetch bookings within a generous window around the new slot
          // (max possible buffer is bounded; 4 hours covers any realistic bufferAfter)
          startTime: { lt: new Date(newEnd.getTime() + 4 * 60 * 60 * 1000) },
          endTime: { gt: new Date(newStart.getTime() - 4 * 60 * 60 * 1000) },
        },
        include: {
          eventType: {
            select: { bufferBefore: true, bufferAfter: true },
          },
        },
      })

      const bufferConflict = nearbyBookings.some((existing) => {
        const existingBufferBefore = existing.eventType.bufferBefore || 0
        const existingBufferAfter = existing.eventType.bufferAfter || 0
        const existingEffectiveStart = new Date(new Date(existing.startTime).getTime() - existingBufferBefore * 60000)
        const existingEffectiveEnd = new Date(new Date(existing.endTime).getTime() + existingBufferAfter * 60000)
        // New slot overlaps with existing booking's effective (buffered) range?
        return newStart < existingEffectiveEnd && newEnd > existingEffectiveStart
      })

      if (bufferConflict) {
        throw new Error('SLOT_TAKEN')
      }

      const newBooking = await tx.booking.create({
        data: {
          eventTypeId,
          hostId,
          inviteeName,
          inviteeEmail,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          timezone,
          notes: notes || null,
          status: 'confirmed',
        },
      })

      // Create booking answers if provided
      if (Array.isArray(answers) && answers.length > 0) {
        await tx.bookingAnswer.createMany({
          data: answers.map(
            (a: { questionId: string; answer: string }) => ({
              bookingId: newBooking.id,
              questionId: a.questionId,
              answer: a.answer,
            })
          ),
        })
      }

      return tx.booking.findUnique({
        where: { id: newBooking.id },
        include: {
          eventType: {
            select: {
              id: true,
              title: true,
              slug: true,
              duration: true,
              color: true,
              location: true,
            },
          },
          answers: {
            include: {
              question: {
                select: {
                  id: true,
                  label: true,
                  type: true,
                },
              },
            },
          },
        },
      })
    })

    return NextResponse.json(booking, { status: 201 })
  } catch (error) {
    // FIXED: BUG-4 — Handle SLOT_TAKEN error specifically with 409 Conflict
    if (error instanceof Error && error.message === 'SLOT_TAKEN') {
      return NextResponse.json(
        { error: 'This slot is no longer available. Please choose another time.' },
        { status: 409 }
      )
    }
    console.error('Error creating booking:', error)
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    )
  }
}
