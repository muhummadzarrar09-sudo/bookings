import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/bookings?hostId=xxx&status=confirmed&eventTypeId=yyy&dateFrom=2024-01-01&dateTo=2024-12-31
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const hostId = searchParams.get('hostId')
    const status = searchParams.get('status')
    const eventTypeId = searchParams.get('eventTypeId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    if (!hostId) {
      return NextResponse.json(
        { error: 'hostId query parameter is required' },
        { status: 400 }
      )
    }

    const where: Record<string, unknown> = { hostId }

    if (status) {
      where.status = status
    }

    if (eventTypeId) {
      where.eventTypeId = eventTypeId
    }

    if (dateFrom || dateTo) {
      where.startTime = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(dateTo) } : {}),
      }
    }

    const bookings = await db.booking.findMany({
      where,
      include: {
        eventType: {
          select: {
            id: true,
            title: true,
            slug: true,
            duration: true,
            color: true,
            location: true,
          },
        },
      },
      orderBy: { startTime: 'asc' },
    })

    return NextResponse.json(bookings)
  } catch (error) {
    console.error('Error fetching bookings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    )
  }
}

// POST /api/bookings
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      eventTypeId,
      hostId,
      inviteeName,
      inviteeEmail,
      startTime,
      endTime,
      timezone,
      notes,
      answers,
    } = body

    if (!eventTypeId || !hostId || !inviteeName || !inviteeEmail || !startTime || !endTime || !timezone) {
      return NextResponse.json(
        { error: 'eventTypeId, hostId, inviteeName, inviteeEmail, startTime, endTime, and timezone are required' },
        { status: 400 }
      )
    }

    // Verify event type exists
    const eventType = await db.eventType.findUnique({
      where: { id: eventTypeId },
    })

    if (!eventType) {
      return NextResponse.json(
        { error: 'Event type not found' },
        { status: 404 }
      )
    }

    // Verify host exists
    const host = await db.user.findUnique({
      where: { id: hostId },
    })

    if (!host) {
      return NextResponse.json(
        { error: 'Host user not found' },
        { status: 404 }
      )
    }

    // Create booking with optional answers in a transaction
    const booking = await db.$transaction(async (tx) => {
      const newBooking = await tx.booking.create({
        data: {
          eventTypeId,
          hostId,
          inviteeName,
          inviteeEmail,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          timezone,
          notes: notes || null,
          status: 'confirmed',
        },
      })

      // Create booking answers if provided
      if (Array.isArray(answers) && answers.length > 0) {
        await tx.bookingAnswer.createMany({
          data: answers.map(
            (a: { questionId: string; answer: string }) => ({
              bookingId: newBooking.id,
              questionId: a.questionId,
              answer: a.answer,
            })
          ),
        })
      }

      return tx.booking.findUnique({
        where: { id: newBooking.id },
        include: {
          eventType: {
            select: {
              id: true,
              title: true,
              slug: true,
              duration: true,
              color: true,
              location: true,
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
        },
      })
    })

    return NextResponse.json(booking, { status: 201 })
  } catch (error) {
    console.error('Error creating booking:', error)
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    )
  }
}
