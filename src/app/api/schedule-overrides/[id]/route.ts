import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PATCH /api/schedule-overrides/[id]
export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = await _request.json()
    const { date, type, startTime, endTime, reason } = body as {
      date?: string
      type?: string
      startTime?: string
      endTime?: string
      reason?: string
    }

    const existing = await db.scheduleOverride.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Schedule override not found' },
        { status: 404 },
      )
    }

    // SEC: ISSUE-5 — Verify caller owns this resource
    // TODO: Replace with session-based auth once NextAuth is configured
    if (!body.userId || existing.userId !== body.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (type && type !== 'override' && type !== 'block') {
      return NextResponse.json(
        { error: 'type must be "override" or "block"' },
        { status: 400 },
      )
    }

    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: 'date must be in YYYY-MM-DD format' },
        { status: 400 },
      )
    }

    const override = await db.scheduleOverride.update({
      where: { id },
      data: {
        ...(date !== undefined && { date }),
        ...(type !== undefined && { type }),
        ...(startTime !== undefined && { startTime: startTime || null }),
        ...(endTime !== undefined && { endTime: endTime || null }),
        ...(reason !== undefined && { reason: reason || null }),
      },
    })

    return NextResponse.json(override)
  } catch (error) {
    console.error('Error updating schedule override:', error)
    return NextResponse.json(
      { error: 'Failed to update schedule override' },
      { status: 500 },
    )
  }
}

// DELETE /api/schedule-overrides/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params

    const existing = await db.scheduleOverride.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Schedule override not found' },
        { status: 404 },
      )
    }

    // SEC: ISSUE-5 — Verify caller owns this resource
    // TODO: Replace with session-based auth once NextAuth is configured
    const requesterId = request.nextUrl.searchParams.get('userId');
    if (!requesterId || existing.userId !== requesterId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.scheduleOverride.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting schedule override:', error)
    return NextResponse.json(
      { error: 'Failed to delete schedule override' },
      { status: 500 },
    )
  }
}
