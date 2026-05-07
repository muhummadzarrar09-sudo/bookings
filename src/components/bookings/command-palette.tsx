'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarPlus,
  LayoutDashboard,
  Settings,
  Calendar,
  Clock,
  Users,
  BarChart3,
  Bell,
  Puzzle,
  Search,
  ArrowRight,
  Hash,
  XCircle,
} from 'lucide-react';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { useAppStore } from '@/lib/store';
import { getEventTypes, getBookings } from '@/lib/api';
import type { AppView } from '@/lib/types';

// ── Navigation Items ──────────────────────────────────────────────────────

const NAV_ITEMS: { label: string; view: AppView; icon: React.ElementType; keywords: string[] }[] = [
  { label: 'Dashboard', view: 'dashboard', icon: LayoutDashboard, keywords: ['home', 'overview'] },
  { label: 'Event Types', view: 'event-types', icon: Calendar, keywords: ['events', 'meetings', 'bookings'] },
  { label: 'Availability', view: 'availability', icon: Clock, keywords: ['schedule', 'hours', 'calendar'] },
  { label: 'Analytics', view: 'analytics', icon: BarChart3, keywords: ['stats', 'charts', 'data'] },
  { label: 'Integrations', view: 'integrations', icon: Puzzle, keywords: ['apps', 'connect', 'zoom', 'slack'] },
  { label: 'Team', view: 'team', icon: Users, keywords: ['members', 'invite', 'round robin'] },
  { label: 'Bookings', view: 'bookings', icon: Calendar, keywords: ['appointments', 'meetings', 'schedule'] },
  { label: 'Notifications', view: 'notifications', icon: Bell, keywords: ['alerts', 'updates'] },
  { label: 'Settings', view: 'settings', icon: Settings, keywords: ['profile', 'account', 'preferences'] },
];

// ── Quick Actions ──────────────────────────────────────────────────────────

const QUICK_ACTIONS: { label: string; action: () => void; icon: React.ElementType; keywords: string[] }[] = [];
// These will be populated dynamically with store actions

// ── Recent Searches (persisted in localStorage) ──────────────────────────

const RECENT_KEY = 'bookings-recent-searches';

function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(RECENT_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(search: string) {
  if (typeof window === 'undefined') return;
  try {
    const recent = getRecentSearches().filter((s) => s !== search);
    recent.unshift(search);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 5)));
  } catch {
    // silently fail
  }
}

function clearRecentSearches() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // silently fail
  }
}

// ── Command Palette Component ────────────────────────────────────────────

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const { setView, navigateToEventType, navigateToBooking, userId } = useAppStore();
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches());

  // Fetch event types for search
  const { data: eventTypes } = useQuery({
    queryKey: ['eventTypes', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  // Fetch bookings for search
  const { data: bookings } = useQuery({
    queryKey: ['bookings-cmd', userId],
    queryFn: () => getBookings({ hostId: userId! }),
    enabled: !!userId,
  });

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  // Handle navigation
  const handleNavigate = useCallback((view: AppView) => {
    setView(view);
    setOpen(false);
  }, [setView]);

  // Handle selecting an event type
  const handleSelectEventType = useCallback((id: string) => {
    navigateToEventType(id);
    setOpen(false);
  }, [navigateToEventType]);

  // Handle selecting a booking
  const handleSelectBooking = useCallback((id: string) => {
    navigateToBooking(id);
    setOpen(false);
  }, [navigateToBooking]);

  // Handle quick action
  const handleCreateEventType = useCallback(() => {
    navigateToEventType(null);
    setOpen(false);
  }, [navigateToEventType]);

  // Handle search submission (for recent searches)
  const handleSearchSubmit = useCallback((search: string) => {
    if (search.trim()) {
      addRecentSearch(search.trim());
      setRecentSearches(getRecentSearches());
    }
  }, []);

  // Handle clear recent searches
  const handleClearRecent = useCallback(() => {
    clearRecentSearches();
    setRecentSearches([]);
  }, []);

  // Upcoming bookings for search
  const upcomingBookings = (bookings ?? [])
    .filter((b) => b.status !== 'cancelled')
    .slice(0, 8);

  // Active event types for search
  const activeEventTypes = (eventTypes ?? [])
    .filter((et) => et.active)
    .slice(0, 8);

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Bookings Command Palette"
      description="Search event types, bookings, and navigate quickly."
    >
      <CommandInput
        placeholder="Search events, bookings, or type a command..."
        onValueChange={(val) => {
          // Track search for recent searches
          if (val.trim()) handleSearchSubmit(val.trim());
        }}
      />
      <CommandList>
        <CommandEmpty>
          <div className="flex flex-col items-center gap-2 py-4">
            <Search className="size-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No results found</p>
          </div>
        </CommandEmpty>

        {/* Quick Actions */}
        <CommandGroup heading="Quick Actions">
          <CommandItem onSelect={handleCreateEventType}>
            <CalendarPlus className="size-4 text-emerald-500" />
            <span>Create New Event Type</span>
          </CommandItem>
          <CommandItem onSelect={() => handleNavigate('dashboard')}>
            <LayoutDashboard className="size-4 text-teal-500" />
            <span>View Dashboard</span>
          </CommandItem>
          <CommandItem onSelect={() => handleNavigate('settings')}>
            <Settings className="size-4 text-amber-500" />
            <span>Open Settings</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <>
            <CommandGroup heading="Recent Searches">
              {recentSearches.map((search) => (
                <CommandItem key={search} onSelect={() => setOpen(false)}>
                  <Hash className="size-4 text-muted-foreground" />
                  <span>{search}</span>
                </CommandItem>
              ))}
              <CommandItem onSelect={handleClearRecent}>
                <XCircle className="size-4 text-muted-foreground" />
                <span className="text-muted-foreground">Clear recent searches</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Navigation */}
        <CommandGroup heading="Navigate">
          {NAV_ITEMS.map((item) => (
            <CommandItem
              key={item.view}
              onSelect={() => handleNavigate(item.view)}
              keywords={item.keywords}
            >
              <item.icon className="size-4 text-muted-foreground" />
              <span>{item.label}</span>
              <CommandShortcut>
                <ArrowRight className="size-3 text-muted-foreground/50" />
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>

        {/* Event Types */}
        {activeEventTypes.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Event Types">
              {activeEventTypes.map((et) => (
                <CommandItem
                  key={et.id}
                  onSelect={() => handleSelectEventType(et.id)}
                  keywords={[et.title, et.slug, et.location ?? '']}
                >
                  <div
                    className="size-3 rounded-full shrink-0"
                    style={{ backgroundColor: et.color }}
                  />
                  <span>{et.title}</span>
                  <CommandShortcut>{et.duration}m</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {/* Bookings */}
        {upcomingBookings.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Upcoming Bookings">
              {upcomingBookings.map((b) => (
                <CommandItem
                  key={b.id}
                  onSelect={() => handleSelectBooking(b.id)}
                  keywords={[b.inviteeName, b.inviteeEmail, b.eventType?.title ?? '']}
                >
                  <Calendar className="size-4 text-muted-foreground" />
                  <span className="truncate">{b.inviteeName}</span>
                  <span className="text-muted-foreground text-xs truncate ml-1">
                    — {b.eventType?.title ?? 'Event'}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
