// HARDENED: ISSUE-1 — Shared timezone helper using Intl.DateTimeFormat.formatToParts
// This avoids the fragile toLocaleString → new Date() round-trip which relies on
// V8's heuristic parser and is not spec-guaranteed across environments.
// Using 'en-CA' locale produces YYYY-MM-DD format which is directly ISO-parseable.

/**
 * Returns the UTC offset in milliseconds for a given IANA timezone at a given date.
 * Positive offset means the timezone is ahead of UTC (east).
 */
export function getTimezoneOffsetMs(timezone: string, date: Date): number {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]))
  // en-CA gives YYYY-MM-DD format — directly ISO-compatible
  const localIso = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`
  const localAsUtc = new Date(localIso + 'Z') // treat local time as UTC to get ms
  return date.getTime() - localAsUtc.getTime()
}
