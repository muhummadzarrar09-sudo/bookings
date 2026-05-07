import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

interface NoteItem {
  id: string
  text: string
  createdAt: string
}

function parseNotes(notes: string | null): NoteItem[] {
  if (!notes) return []
  try {
    const parsed = JSON.parse(notes)
    if (Array.isArray(parsed)) return parsed
    return []
  } catch {
    // If notes is plain text (old format), convert to notes array
    return []
  }
}

function serializeNotes(notes: NoteItem[]): string {
  return JSON.stringify(notes)
}

// POST /api/bookings/[id]/notes — Add a note to booking
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { text } = body

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json(
        { error: 'Note text is required' },
        { status: 400 }
      )
    }

    const existing = await db.booking.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    const notes = parseNotes(existing.notes as string | null)
    const newNote: NoteItem = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    }
    notes.push(newNote)

    const updated = await db.booking.update({
      where: { id },
      data: { notes: serializeNotes(notes) },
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

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error adding note:', error)
    return NextResponse.json(
      { error: 'Failed to add note' },
      { status: 500 }
    )
  }
}

// DELETE /api/bookings/[id]/notes — Remove a note by index
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const noteId = searchParams.get('noteId')

    if (!noteId) {
      return NextResponse.json(
        { error: 'noteId query parameter is required' },
        { status: 400 }
      )
    }

    const existing = await db.booking.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    const notes = parseNotes(existing.notes as string | null)
    const filtered = notes.filter((n) => n.id !== noteId)

    if (filtered.length === notes.length) {
      return NextResponse.json(
        { error: 'Note not found' },
        { status: 404 }
      )
    }

    const updated = await db.booking.update({
      where: { id },
      data: { notes: serializeNotes(filtered) },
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

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error deleting note:', error)
    return NextResponse.json(
      { error: 'Failed to delete note' },
      { status: 500 }
    )
  }
}
