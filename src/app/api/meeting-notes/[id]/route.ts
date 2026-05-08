import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PATCH /api/meeting-notes/[id] — Update a meeting note (content, pinned)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { content, pinned } = body

    // At least one field must be provided
    if (content === undefined && pinned === undefined) {
      return NextResponse.json(
        { error: 'At least one of content or pinned must be provided' },
        { status: 400 }
      )
    }

    const existing = await db.meetingNote.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Meeting note not found' },
        { status: 404 }
      )
    }

    // SEC: ISSUE-5 — Verify caller owns this resource
    // TODO: Replace with session-based auth once NextAuth is configured
    if (!body.userId || existing.userId !== body.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const data: { content?: string; pinned?: boolean } = {}
    if (content !== undefined) {
      if (typeof content !== 'string' || !content.trim()) {
        return NextResponse.json(
          { error: 'Content must be a non-empty string' },
          { status: 400 }
        )
      }
      data.content = content.trim()
    }
    if (pinned !== undefined) {
      data.pinned = Boolean(pinned)
    }

    const updated = await db.meetingNote.update({
      where: { id },
      data,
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

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating meeting note:', error)
    return NextResponse.json(
      { error: 'Failed to update meeting note' },
      { status: 500 }
    )
  }
}

// DELETE /api/meeting-notes/[id] — Delete a meeting note
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existing = await db.meetingNote.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Meeting note not found' },
        { status: 404 }
      )
    }

    // SEC: ISSUE-5 — Verify caller owns this resource
    // TODO: Replace with session-based auth once NextAuth is configured
    const requesterId = request.nextUrl.searchParams.get('userId');
    if (!requesterId || existing.userId !== requesterId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.meetingNote.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting meeting note:', error)
    return NextResponse.json(
      { error: 'Failed to delete meeting note' },
      { status: 500 }
    )
  }
}
