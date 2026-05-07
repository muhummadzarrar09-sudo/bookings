# Task 5-a: Drag-and-Drop Reorder for Event Types

## Summary
Implemented drag-and-drop reordering for event types using HTML5 Drag and Drop API (no external libraries).

## Changes Made

### 1. `src/lib/api.ts`
- Added `reorderEventTypes(orders: Record<string, number>)` function
- Sends PATCH to `/api/event-types` with `{ action: 'reorder', orders }`

### 2. `src/app/api/event-types/route.ts`
- Added PATCH handler for reorder action
- Accepts `{ action: 'reorder', orders: { [id]: position } }`
- Updates positions in a Prisma `$transaction`
- Returns all event types for the user ordered by new position

### 3. `src/components/bookify/event-types-list.tsx`
- Added drag-and-drop state management (`dragIndex`, `dragOverIndex`, `dragOverPosition`, `localOrder`)
- EventTypeCard now receives drag-related props
- Drag handle with `data-drag-handle` attribute for controlled drag initiation
- Visual feedback: opacity reduction, border highlight, insertion indicator line
- Reorder mutation with TanStack Query and toast notifications
- Accessibility: aria-label, role, tabIndex, keyboard handler, focus-visible ring
- Dark mode variants for all new styles

## Lint
- ✅ 0 errors, 1 pre-existing warning
