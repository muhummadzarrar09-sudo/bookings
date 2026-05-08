import NextAuth from 'next-auth'

const handler = NextAuth({
  // TODO: Configure providers, callbacks, and session strategy
  // This skeleton allows next-auth to initialize without crashing
  providers: [],
  secret: process.env.NEXTAUTH_SECRET,
})

export { handler as GET, handler as POST }
