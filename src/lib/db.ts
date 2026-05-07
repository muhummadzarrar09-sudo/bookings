import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Force new PrismaClient if schema version changes (scheduleOverride, webhookEndpoint, etc.)
const existingClient = globalForPrisma.prisma
const needsRecreate = existingClient && !('scheduleOverride' in existingClient)

if (needsRecreate) {
  existingClient?.$disconnect()
  globalForPrisma.prisma = undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db