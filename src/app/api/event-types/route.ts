import { db } from '@/lib/db'
import { z } from 'zod' // SEC: ISSUE-4
import { NextRequest, NextResponse } from 'next/server'
// TODO: AUTH — Wire requireAuth() before production; currently disabled for demo
// import { requireAuth } from '@/lib/auth-guard'

const createEventTypeSchema = z.object({ // SEC: ISSUE-4
  userId: z.string().min(1),
  title: z.string().min(1).max(200),
  slug: z.string()
    .min(1).max(100)
    .regex(/^[a-z0-9-]+$/, 'slug must contain only lowercase letters, numbers, and hyphens'),
  description: z.string().max(2000).optional().nullable(),
  duration: z.number().int().min(5).max(480).default(30), // 5 min to 8 hours
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().nullable(),
  location: z.string().max(500).optional().nullable(),
  locationUrl: z.string().url().max(500).or(z.literal('')).optional().nullable(),
  minNotice: z.number().int().min(0).max(43200).optional(), // 0 to 30 days in minutes
  maxBookings: z.number().int().min(1).max(1000).optional(),
  secret: z.boolean().optional(),
})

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
    // TODO: AUTH — const authResult = await requireAuth(); if (authResult instanceof NextResponse) return authResult;
    const body = await request.json()
    const parseResult = createEventTypeSchema.safeParse(body) // SEC: ISSUE-4
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid event type data', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      ) // SEC: ISSUE-4
    }
    const { userId, title, slug, description, duration, color, location, locationUrl, minNotice, maxBookings, secret } = parseResult.data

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

// PATCH /api/event-types — supports reorder action
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, orders } = body

    if (action === 'reorder') {
      if (!orders || typeof orders !== 'object') {
        return NextResponse.json(
          { error: 'orders object is required for reorder action' },
          { status: 400 }
        )
      }

      // Update positions in a transaction
      await db.$transaction(
        Object.entries(orders as Record<string, number>).map(([id, position]) =>
          db.eventType.update({
            where: { id },
            data: { position },
          })
        )
      )

      // Return updated event types ordered by position
      // Get the userId from the first updated event type
      const firstId = Object.keys(orders)[0]
      const firstEvent = await db.eventType.findUnique({ where: { id: firstId } })
      if (!firstEvent) {
        return NextResponse.json(
          { error: 'Event type not found' },
          { status: 404 }
        )
      }

      const eventTypes = await db.eventType.findMany({
        where: { userId: firstEvent.userId },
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
    }

    return NextResponse.json(
      { error: 'Unknown action. Supported actions: reorder' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error in PATCH event-types:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}

// PUT /api/event-types
export async function PUT(request: NextRequest) {
  try {
    // TODO: AUTH — const authResult = await requireAuth(); if (authResult instanceof NextResponse) return authResult;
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

    // AUDIT-FIX-4: Whitelist updatable fields to prevent mass assignment (e.g. changing userId)
    const allowedFields = ['title', 'slug', 'description', 'duration', 'color', 'location', 'locationUrl', 'minNotice', 'maxBookings', 'bufferBefore', 'bufferAfter', 'secret', 'active', 'position']
    const safeFieldsToUpdate: Record<string, unknown> = {}
    for (const key of allowedFields) {
      if (key in fieldsToUpdate) {
        safeFieldsToUpdate[key] = fieldsToUpdate[key]
      }
    }

    // If slug is being updated, check for uniqueness
    if (safeFieldsToUpdate.slug && safeFieldsToUpdate.slug !== existing.slug) {
      const slugConflict = await db.eventType.findUnique({
        where: {
          userId_slug: {
            userId: existing.userId,
            slug: safeFieldsToUpdate.slug as string,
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
      data: safeFieldsToUpdate, // AUDIT-FIX-4: Use whitelisted fields only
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
    // TODO: AUTH — const authResult = await requireAuth(); if (authResult instanceof NextResponse) return authResult;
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
