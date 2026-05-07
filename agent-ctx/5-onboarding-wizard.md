# Task 5: Onboarding Wizard Component

## Summary
Created `/home/z/my-project/src/components/bookify/onboarding-wizard.tsx` — a comprehensive 5-step onboarding wizard for first-time Bookify users.

## Component Details
- **File**: `src/components/bookify/onboarding-wizard.tsx`
- **Lines**: 983
- **Export**: `OnboardingWizard` (named export)
- **Type**: `'use client'` component

## Features Implemented

### Step 1 - Welcome
- Animated Rocket icon with spring animation and floating Sparkles
- "Welcome to Bookify!" heading with emerald-to-teal gradient text
- Three feature preview cards (Profile, Event Type, Availability)
- "Let's Get Started" CTA button with gradient + shadow

### Step 2 - Profile Setup
- Name input (pre-filled from user data)
- Bio textarea
- Timezone selector with 15 common timezones
- Profile completeness progress bar (percentage-based scoring)
- Helpful hint text based on completeness level

### Step 3 - Create First Event Type
- Event name input
- Duration selector (15/30/45/60 min toggle buttons)
- Color picker (6 preset colors with animated check mark)
- Live preview card showing how the event will look with selected color/duration

### Step 4 - Set Availability
- Day toggle buttons (Mon-Fri pre-selected, Sat/Sun available)
- Start/End time inputs
- "Apply to all selected days" button with toast feedback
- Schedule preview showing all 7 days with active/inactive status

### Step 5 - Complete
- PartyPopper icon with spring animation
- ConfettiParticles component (30 animated particles, 6 colors)
- Summary of all configured settings (Profile, Event Type, Availability)
- Two CTAs: "Go to Dashboard" and "Preview My Booking Page"

### Navigation & Animations
- Back/Next buttons on steps 2-4
- Skip option on optional steps (2-3)
- Step indicators (animated dots with gradient active state)
- Progress bar with emerald-to-teal gradient
- Slide transitions (left/right based on direction) with spring physics
- Backdrop blur overlay with glass morphism card
- Loading spinner on "Complete Setup" button during mutations

### Integration
- Uses `useAppStore` for: `userId`, `setOnboardingCompleted`, `setView`, `navigateToBookingPage`, `setBranding`
- Fetches user data with `useQuery`
- Saves profile via `updateUser` mutation
- Creates event type via `createEventType` mutation
- Updates availability via `updateAvailability` mutation
- Sets branding primary color from event color
- Toast notifications for success/error feedback
- Dark mode support throughout

## Lint Status
- 0 errors, 1 pre-existing warning (react-hook-form `watch()`)
