import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/bookings/export?userId=xxx — Export bookings as CSV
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

    const bookings = await db.booking.findMany({
      where: { hostId: userId },
      include: {
        eventType: {
          select: {
            id: true,
            title: true,
            duration: true,
            color: true,
          },
        },
      },
      orderBy: { startTime: 'desc' },
    })

    // CSV headers
    const headers = [
      'Invitee Name',
      'Invitee Email',
      'Event Type',
      'Duration (min)',
      'Start Time',
      'End Time',
      'Status',
      'Timezone',
      'Notes',
      'Created At',
    ]

    // Build CSV rows
    const rows = bookings.map((b) => {
      const escapeCSV = (val: string) => {
        // SEC: ISSUE-1 — Neutralize CSV formula injection by prefixing dangerous chars with tab
        const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r']
        let safe = val
        if (FORMULA_PREFIXES.some(prefix => safe.startsWith(prefix))) {
          safe = '\t' + safe // prepend tab to neutralize formula execution
        }
        // If value contains comma, quote, or newline, wrap in quotes and escape quotes
        if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
          return `"${safe.replace(/"/g, '""')}"`
        }
        return safe
      }

      return [
        escapeCSV(b.inviteeName),
        escapeCSV(b.inviteeEmail),
        escapeCSV(b.eventType?.title || 'Event'),
        String(b.eventType?.duration || 30),
        new Date(b.startTime).toLocaleString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }),
        new Date(b.endTime).toLocaleString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }),
        b.status,
        b.timezone,
        escapeCSV(b.notes || ''),
        new Date(b.createdAt).toLocaleString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }),
      ].join(',')
    })

    const csvContent = [headers.join(','), ...rows].join('\n')

    // Return CSV with download headers
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv;charset=utf-8;',
        'Content-Disposition': `attachment; filename="bookings-export-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  } catch (error) {
    console.error('Error exporting bookings:', error)
    return NextResponse.json(
      { error: 'Failed to export bookings' },
      { status: 500 }
    )
  }
}
