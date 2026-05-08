import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/questions?eventTypeId=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const eventTypeId = searchParams.get('eventTypeId')

    if (!eventTypeId) {
      return NextResponse.json(
        { error: 'eventTypeId query parameter is required' },
        { status: 400 }
      )
    }

    const questions = await db.bookingQuestion.findMany({
      where: { eventTypeId },
      orderBy: { position: 'asc' },
    })

    return NextResponse.json(questions)
  } catch (error) {
    console.error('Error fetching questions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch questions' },
      { status: 500 }
    )
  }
}

// POST /api/questions
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { eventTypeId, label, type, required, options, position } = body

    if (!eventTypeId || !label) {
      return NextResponse.json(
        { error: 'eventTypeId and label are required' },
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

    // Get the next position if not provided
    let questionPosition = position
    if (questionPosition === undefined || questionPosition === null) {
      const maxPosition = await db.bookingQuestion.aggregate({
        where: { eventTypeId },
        _max: { position: true },
      })
      questionPosition = (maxPosition._max.position ?? -1) + 1
    }

    const question = await db.bookingQuestion.create({
      data: {
        eventTypeId,
        label,
        type: type || 'text',
        required: required ?? false,
        options: options || null,
        position: questionPosition,
      },
    })

    return NextResponse.json(question, { status: 201 })
  } catch (error) {
    console.error('Error creating question:', error)
    return NextResponse.json(
      { error: 'Failed to create question' },
      { status: 500 }
    )
  }
}

// PUT /api/questions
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

    const existing = await db.bookingQuestion.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Question not found' },
        { status: 404 }
      )
    }

    const question = await db.bookingQuestion.update({
      where: { id },
      data: (() => { // FIXED: V6-H6 — field whitelist to prevent mass assignment
        const allowedFields = ['label', 'type', 'required', 'options', 'position'] as const;
        const safeData: Record<string, unknown> = {};
        for (const field of allowedFields) {
          if (field in fieldsToUpdate) safeData[field] = fieldsToUpdate[field];
        }
        return safeData;
      })(),
    })

    return NextResponse.json(question)
  } catch (error) {
    console.error('Error updating question:', error)
    return NextResponse.json(
      { error: 'Failed to update question' },
      { status: 500 }
    )
  }
}

// DELETE /api/questions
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

    const existing = await db.bookingQuestion.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'Question not found' },
        { status: 404 }
      )
    }

    // Cascade delete will handle answers
    await db.bookingQuestion.delete({ where: { id } })

    return NextResponse.json({ message: 'Question deleted successfully' })
  } catch (error) {
    console.error('Error deleting question:', error)
    return NextResponse.json(
      { error: 'Failed to delete question' },
      { status: 500 }
    )
  }
}
