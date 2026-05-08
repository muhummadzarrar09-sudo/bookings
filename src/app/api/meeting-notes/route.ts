import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/meeting-notes?bookingId=xxx — List notes for a booking
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const bookingId = searchParams.get('bookingId')

    if (!bookingId) {
      return NextResponse.json(
        { error: 'bookingId query parameter is required' },
        { status: 400 }
      )
    }

    const notes = await db.meetingNote.findMany({
      where: { bookingId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: [
        { pinned: 'desc' },
        { createdAt: 'desc' },
      ],
    })

    return NextResponse.json(notes)
  } catch (error) {
    console.error('Error fetching meeting notes:', error)
    return NextResponse.json(
      { error: 'Failed to fetch meeting notes' },
      { status: 500 }
    )
  }
}

// POST /api/meeting-notes — Create a meeting note
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { bookingId, content, userId, pinned } = body

    if (!bookingId || !content || !userId) {
      return NextResponse.json(
        { error: 'bookingId, content, and userId are required' },
        { status: 400 }
      )
    }

    if (typeof content !== 'string' || !content.trim()) {
      return NextResponse.json(
        { error: 'Content must be a non-empty string' },
        { status: 400 }
      )
    }

    // Verify booking exists
    const booking = await db.booking.findUnique({ where: { id: bookingId } })
    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const note = await db.meetingNote.create({
      data: {
        content: content.trim(),
        pinned: pinned ?? false,
        bookingId,
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    console.error('Error creating meeting note:', error)
    return NextResponse.json(
      { error: 'Failed to create meeting note' },
      { status: 500 }
    )
  }
}
