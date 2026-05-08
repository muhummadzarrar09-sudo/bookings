import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // SEC: ISSUE-2 — Block seed endpoint in production to prevent data reset
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Seed endpoint is disabled in production' },
        { status: 403 }
      )
    }

    // Fast path: if user already exists with event types, return immediately
    let user = await db.user.findUnique({
      where: { email: 'demo@bookings.com' },
      include: { eventTypes: true, availabilities: true },
    })
    if (user && user.eventTypes.length > 0) {
      return NextResponse.json(user)
    }

    if (!user) {
      // Check if slug is taken by a different user
      const slugUser = await db.user.findUnique({ where: { slug: 'alex-johnson' } })
      if (slugUser) {
        // Use the existing user with that slug
        user = await db.user.update({
          where: { id: slugUser.id },
          data: {
            email: 'demo@bookings.com',
            name: 'Alex Johnson',
            bio: 'Product Designer & Creative Strategist',
            timezone: 'America/New_York',
          },
        })
      } else {
        // Create new user
        user = await db.user.create({
          data: {
            email: 'demo@bookings.com',
            name: 'Alex Johnson',
            slug: 'alex-johnson',
            bio: 'Product Designer & Creative Strategist',
            timezone: 'America/New_York',
          },
        })
      }
    } else {
      // Update existing user (avoid slug conflict)
      user = await db.user.update({
        where: { id: user.id },
        data: {
          name: 'Alex Johnson',
          bio: 'Product Designer & Creative Strategist',
          timezone: 'America/New_York',
        },
      })
    }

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

    // Seed demo integrations
    const twoDaysAgo = new Date()
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)

    const oneHourAgo = new Date()
    oneHourAgo.setHours(oneHourAgo.getHours() - 1)

    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    const threeHoursAgo = new Date()
    threeHoursAgo.setHours(threeHoursAgo.getHours() - 3)

    const [googleCalendarIntegration, zoomIntegration] = await Promise.all([
      db.integration.upsert({
        where: { userId_provider: { userId: user.id, provider: 'google-calendar' } },
        update: {
          name: 'Google Calendar',
          category: 'calendar',
          status: 'connected',
          connectedAt: twoDaysAgo,
          lastSyncAt: oneHourAgo,
          config: JSON.stringify({ defaultCalendar: 'primary', syncDirection: 'two-way', autoAccept: true }),
          scopes: 'calendar.readonly,calendar.events',
          syncEnabled: true,
        },
        create: {
          userId: user.id,
          provider: 'google-calendar',
          name: 'Google Calendar',
          category: 'calendar',
          status: 'connected',
          connectedAt: twoDaysAgo,
          lastSyncAt: oneHourAgo,
          config: JSON.stringify({ defaultCalendar: 'primary', syncDirection: 'two-way', autoAccept: true }),
          scopes: 'calendar.readonly,calendar.events',
          syncEnabled: true,
        },
      }),
      db.integration.upsert({
        where: { userId_provider: { userId: user.id, provider: 'zoom' } },
        update: {
          name: 'Zoom',
          category: 'video',
          status: 'connected',
          connectedAt: oneWeekAgo,
          lastSyncAt: threeHoursAgo,
          config: JSON.stringify({ defaultDuration: 30, autoRecording: false, waitingRoom: true }),
          scopes: 'meeting:write,meeting:read',
          syncEnabled: true,
        },
        create: {
          userId: user.id,
          provider: 'zoom',
          name: 'Zoom',
          category: 'video',
          status: 'connected',
          connectedAt: oneWeekAgo,
          lastSyncAt: threeHoursAgo,
          config: JSON.stringify({ defaultDuration: 30, autoRecording: false, waitingRoom: true }),
          scopes: 'meeting:write,meeting:read',
          syncEnabled: true,
        },
      }),
      db.integration.upsert({
        where: { userId_provider: { userId: user.id, provider: 'slack' } },
        update: {
          name: 'Slack',
          category: 'notification',
          status: 'disconnected',
          connectedAt: null,
          lastSyncAt: null,
          config: null,
          scopes: null,
          syncEnabled: true,
        },
        create: {
          userId: user.id,
          provider: 'slack',
          name: 'Slack',
          category: 'notification',
          status: 'disconnected',
          syncEnabled: true,
        },
      }),
    ])

    // Seed integration logs for connected integrations
    const existingIntegrationLogs = await db.integrationLog.findMany({
      where: { userId: user.id },
    })

    if (existingIntegrationLogs.length === 0) {
      await db.integrationLog.createMany({
        data: [
          {
            integrationId: googleCalendarIntegration.id,
            userId: user.id,
            action: 'connected',
            message: 'Google Calendar connected successfully',
            status: 'success',
          },
          {
            integrationId: googleCalendarIntegration.id,
            userId: user.id,
            action: 'synced',
            message: 'Calendar sync completed',
            status: 'success',
          },
          {
            integrationId: zoomIntegration.id,
            userId: user.id,
            action: 'connected',
            message: 'Zoom connected successfully',
            status: 'success',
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
