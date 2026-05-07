import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/event-types?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const slug = searchParams.get('slug')

    if (!userId && !slug) {
      return NextResponse.json(
        { error: 'userId or slug query parameter is required' },
        { status: 400 }
      )
    }

    const where: Record<string, unknown> = {}
    if (slug) {
      where.slug = slug
    } else {
      where.userId = userId
    }

    const eventTypes = await db.eventType.findMany({
      where,
      include: {
        _count: {
          select: { questions: true },
        },
      },
      orderBy: { position: 'asc' },
    })

    const result = eventTypes.map(({ _count, ...eventType }) => ({
      ...eventType,
      questionCount: _count.questions,
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching event types:', error)
    return NextResponse.json(
      { error: 'Failed to fetch event types' },
      { status: 500 }
    )
  }
}

// POST /api/event-types
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      userId,
      title,
      slug,
      description,
      duration,
      color,
      location,
      locationUrl,
      minNotice,
      maxBookings,
      secret,
    } = body

    if (!userId || !title || !slug) {
      return NextResponse.json(
        { error: 'userId, title, and slug are required' },
        { status: 400 }
      )
    }

    // Check for slug uniqueness within user's event types
    const existing = await db.eventType.findUnique({
      where: { userId_slug: { userId, slug } },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'An event type with this slug already exists for this user' },
        { status: 409 }
      )
    }

    // Get the next position
    const maxPosition = await db.eventType.aggregate({
      where: { userId },
      _max: { position: true },
    })

    const eventType = await db.eventType.create({
      data: {
        title,
        slug,
        description: description || null,
        duration: duration || 30,
        color: color || '#4F46E5',
        location: location || 'In-person meeting',
        locationUrl: locationUrl || null,
        minNotice: minNotice ?? 1440,
        maxBookings: maxBookings ?? 1,
        secret: secret ?? false,
        position: (maxPosition._max.position ?? -1) + 1,
        userId,
      },
      include: {
        _count: {
          select: { questions: true },
        },
      },
    })

    const { _count, ...result } = eventType

    return NextResponse.json(
      { ...result, questionCount: _count.questions },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating event type:', error)
    return NextResponse.json(
      { error: 'Failed to create event type' },
      { status: 500 }
    )
  }
}

// PUT /api/event-types
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...fieldsToUpdate } = body

    if (!id) {
      return NextResponse.json(
        { error: 'id is required' },
        { status: 400 }
      )
    }

    const existing = await db.eventType.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    // If slug is being updated, check for uniqueness
    if (fieldsToUpdate.slug && fieldsToUpdate.slug !== existing.slug) {
      const slugConflict = await db.eventType.findUnique({
        where: {
          userId_slug: {
            userId: existing.userId,
            slug: fieldsToUpdate.slug,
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
      data: fieldsToUpdate,
      include: {
        _count: {
          select: { questions: true },
        },
      },
    })

    const { _count, ...result } = eventType

    return NextResponse.json({ ...result, questionCount: _count.questions })
  } catch (error) {
    console.error('Error updating event type:', error)
    return NextResponse.json(
      { error: 'Failed to update event type' },
      { status: 500 }
    )
  }
}

// DELETE /api/event-types
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json(
        { error: 'id is required' },
        { status: 400 }
      )
    }

    const existing = await db.eventType.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    await db.eventType.delete({ where: { id } })

    return NextResponse.json({ message: 'Event type deleted successfully' })
  } catch (error) {
    console.error('Error deleting event type:', error)
    return NextResponse.json(
      { error: 'Failed to delete event type' },
      { status: 500 }
    )
  }
}
