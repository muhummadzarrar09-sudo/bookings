import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod' // FIXED: V5-BUG-4 — Add Zod for reschedule validation

const rescheduleSchema = z.object({ // FIXED: V5-BUG-4
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  timezone: z.string().min(1).max(100).optional(),
}).refine(
  (data) => new Date(data.endTime) > new Date(data.startTime),
  { message: 'endTime must be after startTime', path: ['endTime'] }
)

// GET /api/bookings/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const booking = await db.booking.findUnique({
      where: { id },
      include: {
        eventType: {
          select: {
            id: true,
            title: true,
            slug: true,
            duration: true,
            color: true,
            location: true,
            locationUrl: true,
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
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            slug: true,
            timezone: true,
          },
        },
      },
    })

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(booking)
  } catch (error) {
    console.error('Error fetching booking:', error)
    return NextResponse.json(
      { error: 'Failed to fetch booking' },
      { status: 500 }
    )
  }
}

// PATCH /api/bookings/[id] — Update booking status or reschedule
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, startTime, endTime, timezone, cancellationReason } = body

    // Support both status-only updates and rescheduling
    const isReschedule = startTime && endTime
    if (!status && !isReschedule) {
      return NextResponse.json(
        { error: 'status or startTime/endTime is required' },
        { status: 400 }
      )
    }

    // FIXED: V5-BUG-4 — Validate reschedule input before processing
    if (isReschedule) {
      const rescheduleValidation = rescheduleSchema.safeParse({ startTime, endTime, timezone })
      if (!rescheduleValidation.success) {
        return NextResponse.json(
          { error: 'Invalid reschedule data', details: rescheduleValidation.error.flatten().fieldErrors },
          { status: 400 }
        ) // FIXED: V5-BUG-4
      }
    }

    if (status) {
      const validStatuses = ['confirmed', 'cancelled', 'pending']
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: `status must be one of: ${validStatuses.join(', ')}` },
          { status: 400 }
        )
      }
    }

    const existing = await db.booking.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    // TODO: Replace userId ownership check with proper session auth once NextAuth is configured
    // FIXED: V4-BUG-3 — Verify caller owns this booking before allowing mutation
    const requesterId = body.userId // caller must supply their userId
    if (!requesterId || existing.hostId !== requesterId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // FIXED: V5-BUG-3 — Reschedule path has its own transactional conflict check and returns early
    if (isReschedule) {
      // FIXED: V5-BUG-3 — Conflict check before rescheduling, same as POST booking creation
      const rescheduleStart = new Date(startTime)
      const rescheduleEnd = new Date(endTime)

      // Fetch event type for buffer settings
      const eventType = await db.eventType.findUnique({
        where: { id: existing.eventTypeId },
        select: { bufferBefore: true, bufferAfter: true },
      })
      const bufferBefore = eventType?.bufferBefore || 0
      const bufferAfter = eventType?.bufferAfter || 0

      const updatedBooking = await db.$transaction(async (tx) => {
        // Check for conflicts with OTHER bookings (exclude the booking being rescheduled)
        const conflict = await tx.booking.findFirst({
          where: {
            hostId: existing.hostId,
            status: { in: ['confirmed', 'pending'] },
            id: { not: id }, // FIXED: V5-BUG-3 — Exclude the booking being rescheduled
            startTime: { lt: new Date(rescheduleEnd.getTime() + bufferAfter * 60000) },
            endTime: { gt: new Date(rescheduleStart.getTime() - bufferBefore * 60000) },
          },
        })

        if (conflict) {
          throw new Error('RESCHEDULE_CONFLICT')
        }

        // AUDIT-FIX-3: Also check if new time lands inside any existing booking's buffer zone
        // (same asymmetric check as POST booking creation — V4-BUG-2)
        const nearbyBookings = await tx.booking.findMany({
          where: {
            hostId: existing.hostId,
            status: { in: ['confirmed', 'pending'] },
            id: { not: id },
            startTime: { lt: new Date(rescheduleEnd.getTime() + 4 * 60 * 60 * 1000) },
            endTime: { gt: new Date(rescheduleStart.getTime() - 4 * 60 * 60 * 1000) },
          },
          include: {
            eventType: {
              select: { bufferBefore: true, bufferAfter: true },
            },
          },
        })

        const bufferConflict = nearbyBookings.some((existingB) => {
          const existingBufBefore = existingB.eventType.bufferBefore || 0
          const existingBufAfter = existingB.eventType.bufferAfter || 0
          const existingEffStart = new Date(new Date(existingB.startTime).getTime() - existingBufBefore * 60000)
          const existingEffEnd = new Date(new Date(existingB.endTime).getTime() + existingBufAfter * 60000)
          return rescheduleStart < existingEffEnd && rescheduleEnd > existingEffStart
        })

        if (bufferConflict) {
          throw new Error('RESCHEDULE_CONFLICT')
        }

        return tx.booking.update({
          where: { id },
          data: {
            startTime: rescheduleStart,
            endTime: rescheduleEnd,
            ...(timezone ? { timezone } : {}),
            ...(existing.status === 'pending' ? { status: 'confirmed' } : {}),
          },
          include: {
            eventType: {
              select: { id: true, title: true, slug: true, duration: true, color: true, location: true, locationUrl: true },
            },
            answers: {
              include: { question: { select: { id: true, label: true, type: true } } },
            },
            host: {
              select: { id: true, name: true, email: true, slug: true, timezone: true },
            },
          },
        })
      })

      return NextResponse.json(updatedBooking)
    }

    // Status-only update path (cancel, confirm, etc.)
    // Build update data
    const updateData: Record<string, unknown> = {}
    if (status) updateData.status = status

    // Handle cancellation reason — prepend to existing notes
    if (status === 'cancelled' && cancellationReason && typeof cancellationReason === 'string' && cancellationReason.trim()) {
      const existingNotes = (existing.notes as string | null) || ''
      updateData.notes = `CANCELLATION REASON: ${cancellationReason.trim()}${existingNotes ? '\n' + existingNotes : ''}`
    }

    const booking = await db.booking.update({
      where: { id },
      data: updateData,
      include: {
        eventType: {
          select: {
            id: true,
            title: true,
            slug: true,
            duration: true,
            color: true,
            location: true,
            locationUrl: true,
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
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            slug: true,
            timezone: true,
          },
        },
      },
    })

    return NextResponse.json(booking)
  } catch (error) {
    // FIXED: V5-BUG-3 — Handle reschedule conflict specifically with 409
    if (error instanceof Error && error.message === 'RESCHEDULE_CONFLICT') {
      return NextResponse.json(
        { error: 'This time slot is no longer available. Please choose another time.' },
        { status: 409 }
      )
    }
    console.error('Error updating booking:', error)
    return NextResponse.json(
      { error: 'Failed to update booking' },
      { status: 500 }
    )
  }
}

// DELETE /api/bookings/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existing = await db.booking.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    // TODO: Replace userId ownership check with proper session auth once NextAuth is configured
    // FIXED: V4-BUG-3 — Verify caller owns this booking
    const requesterId = request.nextUrl.searchParams.get('userId')
    if (!requesterId || existing.hostId !== requesterId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Cascade delete will handle answers
    await db.booking.delete({ where: { id } })

    return NextResponse.json({ message: 'Booking deleted successfully' })
  } catch (error) {
    console.error('Error deleting booking:', error)
    return NextResponse.json(
      { error: 'Failed to delete booking' },
      { status: 500 }
    )
  }
}
