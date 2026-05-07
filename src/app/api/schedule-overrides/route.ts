import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/schedule-overrides?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId query parameter is required' },
        { status: 400 },
      )
    }

    const overrides = await db.scheduleOverride.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
    })

    return NextResponse.json(overrides)
  } catch (error) {
    console.error('Error fetching schedule overrides:', error)
    return NextResponse.json(
      { error: 'Failed to fetch schedule overrides' },
      { status: 500 },
    )
  }
}

// POST /api/schedule-overrides
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, date, type, startTime, endTime, reason } = body as {
      userId: string
      date: string
      type: string
      startTime?: string
      endTime?: string
      reason?: string
    }

    if (!userId || !date || !type) {
      return NextResponse.json(
        { error: 'userId, date, and type are required' },
        { status: 400 },
      )
    }

    if (type !== 'override' && type !== 'block') {
      return NextResponse.json(
        { error: 'type must be "override" or "block"' },
        { status: 400 },
      )
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: 'date must be in YYYY-MM-DD format' },
        { status: 400 },
      )
    }

    const override = await db.scheduleOverride.create({
      data: {
        userId,
        date,
        type,
        startTime: startTime ?? null,
        endTime: endTime ?? null,
        reason: reason ?? null,
      },
    })

    return NextResponse.json(override, { status: 201 })
  } catch (error) {
    console.error('Error creating schedule override:', error)
    return NextResponse.json(
      { error: 'Failed to create schedule override' },
      { status: 500 },
    )
  }
}
