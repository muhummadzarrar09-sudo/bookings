import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Seed user with upsert to avoid duplicates
    const user = await db.user.upsert({
      where: { email: 'demo@bookings.com' },
      update: {
        name: 'Alex Johnson',
        slug: 'alex-johnson',
        bio: 'Product Designer & Creative Strategist',
        timezone: 'America/New_York',
      },
      create: {
        email: 'demo@bookings.com',
        name: 'Alex Johnson',
        slug: 'alex-johnson',
        bio: 'Product Designer & Creative Strategist',
        timezone: 'America/New_York',
      },
    })

    // Seed event types
    const eventTypes = await Promise.all([
      db.eventType.upsert({
        where: { userId_slug: { userId: user.id, slug: 'quick-chat' } },
        update: {
          title: 'Quick Chat',
          duration: 15,
          color: '#10B981',
          description: 'A brief 15-minute chat to connect and discuss quick topics.',
          location: 'Zoom',
          position: 0,
        },
        create: {
          title: 'Quick Chat',
          slug: 'quick-chat',
          duration: 15,
          color: '#10B981',
          description: 'A brief 15-minute chat to connect and discuss quick topics.',
          location: 'Zoom',
          position: 0,
          userId: user.id,
        },
      }),
      db.eventType.upsert({
        where: { userId_slug: { userId: user.id, slug: 'strategy-session' } },
        update: {
          title: 'Strategy Session',
          duration: 30,
          color: '#F59E0B',
          description: 'A 30-minute session to dive into strategy and planning.',
          location: 'Google Meet',
          position: 1,
        },
        create: {
          title: 'Strategy Session',
          slug: 'strategy-session',
          duration: 30,
          color: '#F59E0B',
          description: 'A 30-minute session to dive into strategy and planning.',
          location: 'Google Meet',
          position: 1,
          userId: user.id,
        },
      }),
      db.eventType.upsert({
        where: { userId_slug: { userId: user.id, slug: 'design-review' } },
        update: {
          title: 'Design Review',
          duration: 60,
          color: '#8B5CF6',
          description: 'A comprehensive 60-minute design review and feedback session.',
          location: 'Zoom',
          position: 2,
        },
        create: {
          title: 'Design Review',
          slug: 'design-review',
          duration: 60,
          color: '#8B5CF6',
          description: 'A comprehensive 60-minute design review and feedback session.',
          location: 'Zoom',
          position: 2,
          userId: user.id,
        },
      }),
      db.eventType.upsert({
        where: { userId_slug: { userId: user.id, slug: 'consultation' } },
        update: {
          title: 'Consultation',
          duration: 45,
          color: '#EF4444',
          description: 'A 45-minute consultation to explore your needs and provide guidance.',
          location: 'In-person meeting',
          position: 3,
        },
        create: {
          title: 'Consultation',
          slug: 'consultation',
          duration: 45,
          color: '#EF4444',
          description: 'A 45-minute consultation to explore your needs and provide guidance.',
          location: 'In-person meeting',
          position: 3,
          userId: user.id,
        },
      }),
    ])

    // Seed default availability (Mon-Fri 9:00-17:00)
    const availabilityDays = [
      { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' }, // Monday
      { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' }, // Tuesday
      { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' }, // Wednesday
      { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' }, // Thursday
      { dayOfWeek: 5, startTime: '09:00', endTime: '17:00' }, // Friday
    ]

    for (const avail of availabilityDays) {
      await db.availability.upsert({
        where: {
          userId_dayOfWeek_startTime_endTime: {
            userId: user.id,
            dayOfWeek: avail.dayOfWeek,
            startTime: avail.startTime,
            endTime: avail.endTime,
          },
        },
        update: { active: true },
        create: {
          userId: user.id,
          dayOfWeek: avail.dayOfWeek,
          startTime: avail.startTime,
          endTime: avail.endTime,
          active: true,
        },
      })
    }

    // Seed sample bookings for "Quick Chat" event type
    const quickChat = eventTypes[0]
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(10, 0, 0, 0)

    const dayAfterTomorrow = new Date()
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2)
    dayAfterTomorrow.setHours(14, 0, 0, 0)

    const booking1End = new Date(tomorrow)
    booking1End.setMinutes(booking1End.getMinutes() + quickChat.duration)

    const booking2End = new Date(dayAfterTomorrow)
    booking2End.setMinutes(booking2End.getMinutes() + quickChat.duration)

    // Use createMany with skipDuplicates or check existence
    const existingBookings = await db.booking.findMany({
      where: {
        eventTypeId: quickChat.id,
        hostId: user.id,
      },
    })

    if (existingBookings.length === 0) {
      await db.booking.createMany({
        data: [
          {
            eventTypeId: quickChat.id,
            hostId: user.id,
            inviteeName: 'Sarah Miller',
            inviteeEmail: 'sarah@example.com',
            startTime: tomorrow,
            endTime: booking1End,
            status: 'confirmed',
            timezone: 'America/New_York',
            notes: 'Looking forward to discussing the project timeline.',
          },
          {
            eventTypeId: quickChat.id,
            hostId: user.id,
            inviteeName: 'James Wilson',
            inviteeEmail: 'james@example.com',
            startTime: dayAfterTomorrow,
            endTime: booking2End,
            status: 'pending',
            timezone: 'America/New_York',
            notes: 'Would like to chat about potential collaboration.',
          },
        ],
      })
    }

    const seededUser = await db.user.findUnique({
      where: { id: user.id },
      include: {
        eventTypes: true,
        availabilities: true,
      },
    })

    return NextResponse.json(seededUser)
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json(
      { error: 'Failed to seed database', details: String(error) },
      { status: 500 }
    )
  }
}
