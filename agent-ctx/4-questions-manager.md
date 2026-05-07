# Task 4: Questions Manager Component

## Summary
Created `/home/z/my-project/src/components/bookify/questions-manager.tsx` — a dedicated Custom Questions Manager page for the Bookify scheduling platform.

## Component: `QuestionsManager`
- **994 lines** of rich, detailed UI code
- `'use client'` component with all required imports

## Features Implemented
1. **Header**: "Custom Questions" title with gradient HelpCircle icon, subtitle, "Create Question" button
2. **Stats Row**: 3 stat cards with gradient top accents — Total Questions, Required Questions, Event Types Using Questions
3. **Questions List**: Animated question cards with:
   - GripVertical drag handle (visual only)
   - Question label/text
   - Type badges (Text=emerald, Textarea=teal, Select=violet, Phone=amber)
   - Required badge (rose colored)
   - "Used in X event types" indicator with event type name badges
   - Edit, Delete, and More (duplicate/expand) action buttons
   - Expandable options section for Select-type questions
4. **Create/Edit Question Dialog**: Full form with:
   - Question text input
   - Question type selector with descriptions
   - Required toggle switch
   - Options manager for Select type (add/remove with Enter key support)
   - Assign to event types via checkboxes with color dots
   - Save/Cancel with loading spinner
5. **Filter/Sort**: Search input with icon, type filter dropdown
6. **Empty States**: Two states — no questions at all (with animated illustration + CTA), and no matching results (with clear filters button)
7. **Styling**: Emerald/teal color scheme, dark mode support, motion animations, gradient borders, premium card styling, card-glow hover effect

## Technical Details
- Uses `useQuery` with `getEventTypes` to fetch event types
- Uses `useMutation` for create, update, delete operations
- Uses `useQueryClient` for cache invalidation
- Uses `useAppStore` for userId
- Local state management for questions (mock data with 4 initial questions)
- `toast` from sonner for notifications
- `AnimatePresence` for smooth list animations
- `Checkbox` component for event type assignment
- All dark mode classes included (`dark:` variants)
