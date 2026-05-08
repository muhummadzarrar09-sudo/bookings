import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Force a new PrismaClient if the cached one doesn't have the integration model
// (handles hot-reload after schema changes without server restart)
if (globalForPrisma.prisma && !(globalForPrisma.prisma as Record<string, unknown>).integration) {
  globalForPrisma.prisma = undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
