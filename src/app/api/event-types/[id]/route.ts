import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/event-types/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const eventType = await db.eventType.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { position: 'asc' },
        },
        _count: {
          select: { bookings: true },
        },
      },
    })

    if (!eventType) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(eventType)
  } catch (error) {
    console.error('Error fetching event type:', error)
    return NextResponse.json(
      { error: 'Failed to fetch event type' },
      { status: 500 }
    )
  }
}

// PATCH /api/event-types/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const existing = await db.eventType.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    // If slug is being updated, check for uniqueness
    if (body.slug && body.slug !== existing.slug) {
      const slugConflict = await db.eventType.findUnique({
        where: {
          userId_slug: {
            userId: existing.userId,
            slug: body.slug,
          },
        },
      })
      if (slugConflict) {
        return NextResponse.json(
          { error: 'An event type with this slug already exists for this user' },
          { status: 409 }
        )
      }
    }

    const eventType = await db.eventType.update({
      where: { id },
      data: (() => { // FIXED: V6-H1 — field whitelist to prevent mass assignment
        const allowedFields = ['title', 'slug', 'description', 'duration', 'color', 'active', 'position', 'location', 'locationUrl', 'minNotice', 'maxBookings', 'bufferBefore', 'bufferAfter', 'secret'] as const;
        const safeData: Record<string, unknown> = {};
        for (const field of allowedFields) {
          if (field in body) safeData[field] = body[field];
        }
        return safeData;
      })(),
      include: {
        questions: {
          orderBy: { position: 'asc' },
        },
      },
    })

    return NextResponse.json(eventType)
  } catch (error) {
    console.error('Error updating event type:', error)
    return NextResponse.json(
      { error: 'Failed to update event type' },
      { status: 500 }
    )
  }
}

// DELETE /api/event-types/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existing = await db.eventType.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    // SEC: ISSUE-5 — Verify caller owns this resource
    // TODO: Replace with session-based auth once NextAuth is configured
    const requesterId = request.nextUrl.searchParams.get('userId')
    if (!requesterId || existing.userId !== requesterId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Cascade delete will handle questions, answers, and bookings
    await db.eventType.delete({ where: { id } })

    return NextResponse.json({ message: 'Event type and all related data deleted successfully' })
  } catch (error) {
    console.error('Error deleting event type:', error)
    return NextResponse.json(
      { error: 'Failed to delete event type' },
      { status: 500 }
    )
  }
}
