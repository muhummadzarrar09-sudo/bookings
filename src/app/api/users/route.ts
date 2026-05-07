import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/users?id=xxx or /api/users?slug=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const slug = searchParams.get('slug')

    if (!id && !slug) {
      return NextResponse.json(
        { error: 'Either id or slug query parameter is required' },
        { status: 400 }
      )
    }

    const where: Record<string, string> = {}
    if (id) where.id = id
    if (slug) where.slug = slug

    const user = await db.user.findUnique({
      where,
      include: {
        eventTypes: {
          where: { active: true },
          orderBy: { position: 'asc' },
        },
        availabilities: {
          orderBy: { dayOfWeek: 'asc' },
        },
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    )
  }
}

// PUT /api/users
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, bio, timezone, slug } = body

    if (!id) {
      return NextResponse.json(
        { error: 'id is required' },
        { status: 400 }
      )
    }

    const existing = await db.user.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // If slug is being updated, check for uniqueness
    if (slug && slug !== existing.slug) {
      const slugConflict = await db.user.findUnique({
        where: { slug },
      })
      if (slugConflict) {
        return NextResponse.json(
          { error: 'A user with this slug already exists' },
          { status: 409 }
        )
      }
    }

    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (bio !== undefined) updateData.bio = bio
    if (timezone !== undefined) updateData.timezone = timezone
    if (slug !== undefined) updateData.slug = slug

    const user = await db.user.update({
      where: { id },
      data: updateData,
      include: {
        eventTypes: {
          orderBy: { position: 'asc' },
        },
        availabilities: {
          orderBy: { dayOfWeek: 'asc' },
        },
      },
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    )
  }
}
