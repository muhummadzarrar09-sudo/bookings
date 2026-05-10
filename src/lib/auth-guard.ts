import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

export async function requireAuth(): Promise<{ userId: string } | NextResponse> {
  const session = await getServerSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  // Return the authenticated userId from the session
  // Adjust to match your actual session shape once next-auth is configured
  return { userId: (session.user as { id?: string }).id ?? '' }
}
