import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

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

    // Build update data
    const updateData: Record<string, unknown> = {}
    if (status) updateData.status = status

    // Handle cancellation reason — prepend to existing notes
    if (status === 'cancelled' && cancellationReason && typeof cancellationReason === 'string' && cancellationReason.trim()) {
      const existingNotes = (existing.notes as string | null) || ''
      updateData.notes = `CANCELLATION REASON: ${cancellationReason.trim()}${existingNotes ? '\n' + existingNotes : ''}`
    }

    if (isReschedule) {
      updateData.startTime = new Date(startTime)
      updateData.endTime = new Date(endTime)
      if (timezone) updateData.timezone = timezone
      // Auto-confirm pending bookings when rescheduling
      if (existing.status === 'pending') {
        updateData.status = 'confirmed'
      }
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
