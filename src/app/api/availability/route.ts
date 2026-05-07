import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/availability?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId query parameter is required' },
        { status: 400 }
      )
    }

    const availability = await db.availability.findMany({
      where: { userId },
      orderBy: { dayOfWeek: 'asc' },
    })

    return NextResponse.json(availability)
  } catch (error) {
    console.error('Error fetching availability:', error)
    return NextResponse.json(
      { error: 'Failed to fetch availability' },
      { status: 500 }
    )
  }
}

// PUT /api/availability — Replace all availability for a user
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, schedule } = body as {
      userId: string
      schedule: Array<{
        dayOfWeek: number
        startTime: string
        endTime: string
        active: boolean
      }>
    }

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      )
    }

    if (!Array.isArray(schedule)) {
      return NextResponse.json(
        { error: 'schedule must be an array' },
        { status: 400 }
      )
    }

    // Validate schedule entries
    for (const entry of schedule) {
      if (
        typeof entry.dayOfWeek !== 'number' ||
        entry.dayOfWeek < 0 ||
        entry.dayOfWeek > 6
      ) {
        return NextResponse.json(
          { error: 'dayOfWeek must be a number between 0 and 6' },
          { status: 400 }
        )
      }
      if (!entry.startTime || !entry.endTime) {
        return NextResponse.json(
          { error: 'startTime and endTime are required for each schedule entry' },
          { status: 400 }
        )
      }
    }

    // Delete existing availability and create new entries in a transaction
    const result = await db.$transaction(async (tx) => {
      await tx.availability.deleteMany({
        where: { userId },
      })

      if (schedule.length > 0) {
        await tx.availability.createMany({
          data: schedule.map((entry) => ({
            userId,
            dayOfWeek: entry.dayOfWeek,
            startTime: entry.startTime,
            endTime: entry.endTime,
            active: entry.active ?? true,
          })),
        })
      }

      return tx.availability.findMany({
        where: { userId },
        orderBy: { dayOfWeek: 'asc' },
      })
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error updating availability:', error)
    return NextResponse.json(
      { error: 'Failed to update availability' },
      { status: 500 }
    )
  }
}
