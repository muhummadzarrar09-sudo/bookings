# Task 2 - Branding API & DB Persistence

## Summary

Implemented full database persistence for branding settings by creating the Branding API, updating the TypeScript types to match the DB schema, and wiring the branding page to fetch/save from the database via TanStack Query mutations.

## Changes Made

### 1. `src/lib/types.ts` — Updated BrandingSettings interface
- Changed `hideBookifyBranding: boolean` → `hideBranding: boolean` to match the Prisma `BrandingSetting` model's `hideBranding` field

### 2. `src/lib/store.ts` — Updated Zustand default
- Changed `hideBookifyBranding: false` → `hideBranding: false` in the branding defaults

### 3. `src/app/api/branding/route.ts` — NEW: Branding API endpoint
- **GET**: Accepts `?userId=xxx` query param. Returns the user's branding settings from DB. If none exist, returns default values.
- **PUT**: Accepts `{ userId, primaryColor, secondaryColor, fontFamily, welcomeMessage, logoUrl, hideBranding, customCss }` in body. Uses Prisma `upsert` to create or update the branding settings for the user. Returns the saved branding data.

### 4. `src/lib/api.ts` — Added branding API helpers
- Added `getBranding(userId: string)` — fetches from `/api/branding?userId=xxx`
- Added `updateBranding(userId: string, data: Partial<BrandingSettings>)` — PUTs to `/api/branding`
- Added `BrandingSettings` to the type imports

### 5. `src/components/bookify/branding-page.tsx` — Wired to DB
- Added `useQuery` for `['branding', userId]` to fetch branding from `/api/branding?userId=xxx` on load
- Added `useEffect` to initialize Zustand store from DB data when it loads
- Added `useMutation` (`brandingMutation`) to save branding to `/api/branding` (PUT)
- Added `handleSave` callback that persists branding to DB via mutation AND updates Zustand store
- Added "Save Changes" button in the header with loading spinner (Loader2) and disabled state during mutation
- Updated `handleReset` to also persist reset to DB via mutation
- Updated all `hideBookifyBranding` references → `hideBranding` (Switch checked, onCheckedChange, preview footer conditional)
- Updated `DEFAULT_BRANDING` constant to use `hideBranding` and proper `null as string | null` type for logoUrl
- Added imports: `useEffect`, `useMutation`, `useQueryClient`, `getBranding`, `updateBranding`, `Save`, `Loader2`

## Lint Status
- ✅ 0 errors, 1 pre-existing warning (react-hook-form watch)
