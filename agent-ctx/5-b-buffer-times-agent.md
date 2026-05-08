# Task 5-b: Buffer Times & Minimum Scheduling Notice UI

## Summary
Enhanced the event type editor form with premium Card-based UI for buffer times and scheduling notice settings.

## Changes Made
- **File modified**: `src/components/bookings/event-type-editor.tsx`
- Added `Clock`, `AlertTriangle` icon imports
- Updated zod schema: `bufferBefore`/`bufferAfter` with min(0).max(120), `minNotice` with min(0)
- Added form watches: `watchDuration`, `watchBufferBefore`, `watchBufferAfter`, `watchMinNotice`
- Replaced plain Scheduling Settings section with:
  1. **Buffer Times Card** — number inputs with "minutes" suffix, quick presets, animated timeline preview (amber/emerald/teal blocks)
  2. **Scheduling Notice Card** — Select dropdown with friendly label display
  3. **Secret Event Toggle** — preserved from original

## No Changes Needed
- Prisma schema already has bufferBefore, bufferAfter, minNotice fields
- API routes already handle these fields
- Form default values and submission already include these fields

## Lint Status
- 0 errors, 1 pre-existing warning (react-hook-form watch())
