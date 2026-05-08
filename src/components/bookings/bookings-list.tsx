'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Clock,
  Search,
  Eye,
  XCircle,
  Inbox,
  CheckCircle2,
  XCircle as CancelIcon,
  Timer,
  FileText,
  Download,
  LayoutList,
  CalendarDays,
  Trash2,
  CheckSquare,
  Square,
  Home,
  ChevronRight,
  ArrowUpDown,
  CalendarRange,
} from 'lucide-react';
import { format, parseISO, isAfter, isBefore, isSameDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isToday, isSameMonth, startOfDay, endOfDay, startOfToday, endOfToday, startOfWeek as startOfCurrentWeek, endOfWeek as endOfCurrentWeek, startOfMonth as startOfCurrentMonth, endOfMonth as endOfCurrentMonth, subDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useAppStore } from '@/lib/store';
import { getBookings, getEventTypes, cancelBooking } from '@/lib/api';
import type { Booking, EventType } from '@/lib/types';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';

// ── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function statusConfig(status: string) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        variant: 'default' as const,
        className: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25',
        icon: CheckCircle2,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        variant: 'destructive' as const,
        className: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/25',
        icon: CancelIcon,
      };
    case 'pending':
    default:
      return {
        label: 'Pending',
        variant: 'secondary' as const,
        className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/25',
        icon: Timer,
      };
  }
}

// ── Date Range Helpers ────────────────────────────────────────────────────

type DateRangeFilter = 'all' | 'today' | 'week' | 'month' | 'custom';

function getDateRangeFilter(range: DateRangeFilter): { from?: Date; to?: Date } {
  const now = new Date();
  switch (range) {
    case 'today':
      return { from: startOfDay(now), to: endOfDay(now) };
    case 'week':
      return { from: startOfCurrentWeek(now, { weekStartsOn: 0 }), to: endOfCurrentWeek(now, { weekStartsOn: 0 }) };
    case 'month':
      return { from: startOfCurrentMonth(now), to: endOfCurrentMonth(now) };
    case 'custom':
    case 'all':
    default:
      return {};
  }
}

// ── CSV Export (server-side) ──────────────────────────────────────────────────

async function exportToCSVFromServer(userId: string): Promise<void> {
  const res = await fetch(`/api/bookings/export?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) {
    throw new Error('Failed to export bookings');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // Extract filename from Content-Disposition header, or use default
  const disposition = res.headers.get('Content-Disposition');
  const filenameMatch = disposition?.match(/filename="?(.+?)"?$/);
  link.download = filenameMatch?.[1] || `bookings-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ── Booking Card ────────────────────────────────────────────────────────────

function BookingCard({
  booking,
  onViewDetails,
  onCancel,
  selected,
  onToggleSelect,
  showCheckbox,
}: {
  booking: Booking;
  onViewDetails: () => void;
  onCancel: () => void;
  selected?: boolean;
  onToggleSelect?: () => void;
  showCheckbox?: boolean;
}) {
  const status = statusConfig(booking.status);
  const StatusIcon = status.icon;
  const isUpcoming = isAfter(parseISO(booking.startTime), new Date());
  const eventColor = (booking.eventType as EventType | undefined)?.color || '#10B981';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
    >
      <Card className={`hover:shadow-lg transition-all duration-300 cursor-pointer group border-l-[3px] hover:-translate-y-0.5 dark:hover:shadow-emerald-500/5 card-glow shadow-expand relative ${selected ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-background' : ''}`} onClick={onViewDetails} style={{ borderLeftColor: eventColor }}>
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            {/* Color-coded timeline dot */}
            <div className="flex flex-col items-center gap-1 pt-1">
              <div className="size-3 rounded-full ring-2 ring-background shadow-sm" style={{ backgroundColor: eventColor }} />
              {isUpcoming && (
                <div className="w-px h-6 bg-gradient-to-b from-border to-transparent" />
              )}
            </div>

            {/* Checkbox */}
            {showCheckbox && onToggleSelect && (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleSelect(); }}
                className="mt-1 shrink-0"
              >
                {selected ? (
                  <CheckSquare className="size-5 text-emerald-500" />
                ) : (
                  <Square className="size-5 text-muted-foreground/40 hover:text-muted-foreground transition-colors" />
                )}
              </button>
            )}

            {/* Avatar */}
            <Avatar className="size-10 shrink-0">
              <AvatarFallback className="bg-muted text-muted-foreground text-sm font-semibold">
                {getInitials(booking.inviteeName)}
              </AvatarFallback>
            </Avatar>

            {/* Main content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {booking.inviteeName}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">{booking.inviteeEmail}</p>
                </div>
                <Badge variant="outline" className={status.className}>
                  <StatusIcon className="size-3 mr-1" />
                  {status.label}
                </Badge>
              </div>

              <div className="flex items-center gap-3 mt-2">
                {/* Event type with color dot */}
                <div className="flex items-center gap-1.5">
                  <div
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: eventColor }}
                  />
                  <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                    {(booking.eventType as EventType | undefined)?.title || 'Event'}
                  </span>
                </div>

                {/* Date & Time */}
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="size-3" />
                  {format(parseISO(booking.startTime), 'MMM d')}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3" />
                  {format(parseISO(booking.startTime), 'h:mm a')}
                </div>
              </div>

              {/* Notes preview */}
              {booking.notes && (
                <div className="flex items-start gap-1.5 mt-2">
                  <FileText className="size-3 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-xs text-muted-foreground line-clamp-1">{booking.notes}</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 transition-all duration-200 hover:scale-110 active:scale-95"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewDetails();
                }}
              >
                <Eye className="size-4" />
              </Button>
              {isUpcoming && booking.status !== 'cancelled' && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-destructive hover:text-destructive transition-all duration-200 hover:scale-110 active:scale-95"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCancel();
                  }}
                >
                  <XCircle className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Calendar View ────────────────────────────────────────────────────────────

function CalendarView({
  bookings,
  onBookingClick,
}: {
  bookings: Booking[];
  onBookingClick: (id: string) => void;
}) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today);
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const bookingsByDate = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    for (const b of bookings) {
      const key = format(parseISO(b.startTime), 'yyyy-MM-dd');
      if (!map[key]) map[key] = [];
      map[key].push(b);
    }
    return map;
  }, [bookings]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1))}>
          ← Prev
        </Button>
        <h3 className="text-sm font-semibold">{format(currentMonth, 'MMMM yyyy')}</h3>
        <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1))}>
          Next →
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
        {/* Header row */}
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="bg-muted px-1 py-2 text-center text-xs font-medium text-muted-foreground">
            {d}
          </div>
        ))}
        {days.map((day) => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const dayBookings = bookingsByDate[dateKey] || [];
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isTodayDate = isToday(day);

          return (
            <div
              key={day.toISOString()}
              className={`bg-card min-h-[80px] p-1 transition-colors ${
                !isCurrentMonth ? 'opacity-40' : ''
              } ${isTodayDate ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''}`}
            >
              <div className={`text-xs font-medium mb-1 ${isTodayDate ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                {format(day, 'd')}
              </div>
              <div className="space-y-0.5 max-h-[56px] overflow-hidden">
                {dayBookings.slice(0, 3).map((b) => {
                  const color = (b.eventType as EventType | undefined)?.color || '#10B981';
                  return (
                    <button
                      key={b.id}
                      onClick={() => onBookingClick(b.id)}
                      className="w-full text-left text-[10px] truncate rounded px-1 py-0.5 hover:opacity-80 transition-opacity"
                      style={{ backgroundColor: `${color}20`, color }}
                    >
                      {format(parseISO(b.startTime), 'h:mm')} {b.inviteeName}
                    </button>
                  );
                })}
                {dayBookings.length > 3 && (
                  <p className="text-[9px] text-muted-foreground pl-1">+{dayBookings.length - 3} more</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({ tab }: { tab: string }) {
  const { navigateToBookingPage } = useAppStore();
  const { userId } = useAppStore();
  const { data: eventTypes } = useQuery({
    queryKey: ['eventTypes', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  const messages: Record<string, { title: string; description: string; icon: React.ElementType; ctaLabel?: string; ctaAction?: () => void }> = {
    upcoming: {
      title: 'No upcoming bookings',
      description: 'When someone books a meeting, it will appear here. Share your booking link to get started!',
      icon: Calendar,
      ctaLabel: 'Share Booking Link',
      ctaAction: () => {
        const firstActive = eventTypes?.find((et) => et.active);
        if (firstActive) navigateToBookingPage(firstActive.slug);
      },
    },
    past: {
      title: 'No past bookings',
      description: 'Past meetings will appear here once completed. Keep scheduling to build your history!',
      icon: Clock,
    },
    cancelled: {
      title: 'No cancelled bookings',
      description: 'Cancelled bookings will appear here. A clean slate is always good!',
      icon: Inbox,
    },
  };

  const msg = messages[tab] || messages.upcoming;
  const Icon = msg.icon;

  return (
    <div className="relative flex flex-col items-center justify-center py-16 sm:py-20 text-center overflow-hidden rounded-2xl">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-violet-50/30 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-violet-950/10" />
      <div className="absolute inset-0 noise-overlay" />
      {/* Decorative orbs */}
      <div className="absolute top-6 left-1/3 size-8 rounded-full bg-emerald-200/40 dark:bg-emerald-800/20 blur-sm animate-float" />
      <div className="absolute bottom-8 right-1/3 size-6 rounded-full bg-teal-200/40 dark:bg-teal-800/20 blur-sm animate-float" style={{ animationDelay: '1s' }} />
      <div className="absolute top-1/2 right-6 size-4 rounded-full bg-violet-200/30 dark:bg-violet-800/15 blur-sm animate-float" style={{ animationDelay: '2s' }} />

      <div className="relative z-10">
        <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/40 shadow-lg shadow-emerald-200/30 dark:shadow-emerald-900/30 animate-float">
          <Icon className="size-10 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">{msg.title}</h3>
        <p className="mt-2 max-w-xs mx-auto text-sm text-muted-foreground leading-relaxed">{msg.description}</p>
        {msg.ctaLabel && msg.ctaAction && (
          <Button
            onClick={msg.ctaAction}
            className="mt-6 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-200/40 dark:shadow-emerald-900/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
          >
            {msg.ctaLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

// ── Loading Skeletons ───────────────────────────────────────────────────────

function BookingCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="size-10 rounded-full skeleton-shimmer" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <div className="h-4 w-32 rounded skeleton-shimmer" />
                <div className="h-3 w-40 rounded skeleton-shimmer" />
              </div>
              <div className="h-5 w-20 rounded-full skeleton-shimmer" />
            </div>
            <div className="flex items-center gap-3">
              <div className="h-3 w-16 rounded skeleton-shimmer" />
              <div className="h-3 w-20 rounded skeleton-shimmer" />
              <div className="h-3 w-14 rounded skeleton-shimmer" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Bookings List ──────────────────────────────────────────────────────

export default function BookingsList() {
  const { navigateToBooking, userId } = useAppStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEventType, setFilterEventType] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkMode, setBulkMode] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dateRangeFilter, setDateRangeFilter] = useState<DateRangeFilter>('all');
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'status'>('date');
  const PAGE_SIZE = 10;

  useEffect(() => {
    if (!userId) return;
    async function load() {
      setLoading(true);
      try {
        const [allBookings, ets] = await Promise.all([
          getBookings({ hostId: userId }),
          getEventTypes(userId),
        ]);
        setBookings(allBookings);
        setEventTypes(ets);
      } catch {
        // On error, show empty
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [userId]);

  // ── Filtered bookings ──────────────────────────────────────────────────
  const filteredBookings = useMemo(() => {
    const now = new Date();

    let result = [...bookings];

    // Filter by tab
    if (activeTab === 'upcoming') {
      result = result.filter(
        (b) => isAfter(parseISO(b.startTime), now) && b.status !== 'cancelled'
      );
    } else if (activeTab === 'past') {
      result = result.filter(
        (b) => isBefore(parseISO(b.startTime), now) && b.status !== 'cancelled'
      );
    } else if (activeTab === 'cancelled') {
      result = result.filter((b) => b.status === 'cancelled');
    }

    // Filter by date range
    if (dateRangeFilter !== 'all') {
      const range = getDateRangeFilter(dateRangeFilter);
      if (range.from) {
        result = result.filter((b) => !isBefore(parseISO(b.startTime), range.from!));
      }
      if (range.to) {
        result = result.filter((b) => !isAfter(parseISO(b.startTime), range.to!));
      }
    }

    // Filter by event type
    if (filterEventType !== 'all') {
      result = result.filter((b) => b.eventTypeId === filterEventType);
    }

    // Filter by search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (b) =>
          b.inviteeName.toLowerCase().includes(q) ||
          b.inviteeEmail.toLowerCase().includes(q) ||
          (b.notes && b.notes.toLowerCase().includes(q)) ||
          ((b.eventType as EventType | undefined)?.title || '').toLowerCase().includes(q)
      );
    }

    // Sort
    switch (sortBy) {
      case 'name':
        result.sort((a, b) => a.inviteeName.localeCompare(b.inviteeName));
        break;
      case 'status':
        result.sort((a, b) => a.status.localeCompare(b.status));
        break;
      case 'date':
      default:
        // Sort by start time (upcoming: soonest first, past: most recent first)
        if (activeTab === 'upcoming') {
          result.sort((a, b) => a.startTime.localeCompare(b.startTime));
        } else {
          result.sort((a, b) => b.startTime.localeCompare(a.startTime));
        }
        break;
    }

    return result;
  }, [bookings, activeTab, filterEventType, searchQuery, dateRangeFilter, sortBy]);

  // ── Pagination ─────────────────────────────────────────────────────────
  const totalPages = Math.ceil(filteredBookings.length / PAGE_SIZE);
  const paginatedBookings = filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [activeTab, filterEventType, searchQuery, dateRangeFilter, sortBy]);

  const handleCancelBooking = async (bookingId: string) => {
    navigateToBooking(bookingId);
  };

  // ── Bulk actions ───────────────────────────────────────────────────────
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkCancel = async () => {
    if (!userId) { // FIXED: V6-BUG-1 — Guard against null userId before bulk cancel
      toast.error('You must be logged in to cancel bookings');
      return;
    }
    const toCancel = bookings.filter(
      (b) => selectedIds.has(b.id) && b.status !== 'cancelled'
    );
    let cancelled = 0;
    for (const b of toCancel) {
      try {
        await cancelBooking(b.id, userId, 'Cancelled via bulk action'); // FIXED: V5-BUG-1
        cancelled++;
      } catch {
        // skip
      }
    }
    if (cancelled > 0) {
      toast.success(`Cancelled ${cancelled} booking${cancelled > 1 ? 's' : ''}`);
      setSelectedIds(new Set());
      setBulkMode(false);
      // Refresh
      if (userId) {
        const allBookings = await getBookings({ hostId: userId });
        setBookings(allBookings);
      }
    }
  };

  const selectAll = () => {
    const allIds = filteredBookings.map((b) => b.id);
    setSelectedIds(new Set(allIds));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-6">
      {/* ── Breadcrumb ──────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Home className="size-3.5" />
        <ChevronRight className="size-3" />
        <span className="breadcrumb-item">Dashboard</span>
        <ChevronRight className="size-3" />
        <span className="breadcrumb-active">Bookings</span>
      </motion.div>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bookings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your scheduled meetings
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search bookings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full sm:w-64 transition-all duration-200 focus:w-72 dark:bg-card focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800"
            />
          </div>
          <Select value={filterEventType} onValueChange={setFilterEventType}>
            <SelectTrigger className="w-full sm:w-44 transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600">
              <SelectValue placeholder="Event type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Events</SelectItem>
              {eventTypes.map((et) => (
                <SelectItem key={et.id} value={et.id}>
                  <div className="flex items-center gap-2">
                    <div
                      className="size-2 rounded-full"
                      style={{ backgroundColor: et.color }}
                    />
                    {et.title}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ── Action Bar ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {/* View toggle */}
          <div className="flex items-center rounded-lg border border-border bg-muted/50 p-0.5">
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className={`h-7 text-xs gap-1.5 ${viewMode === 'list' ? 'bg-emerald-500 text-white hover:bg-emerald-600' : ''}`}
            >
              <LayoutList className="size-3.5" />
              List
            </Button>
            <Button
              variant={viewMode === 'calendar' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('calendar')}
              className={`h-7 text-xs gap-1.5 ${viewMode === 'calendar' ? 'bg-emerald-500 text-white hover:bg-emerald-600' : ''}`}
            >
              <CalendarDays className="size-3.5" />
              Calendar
            </Button>
          </div>

          {/* Date Range Filter */}
          <Select value={dateRangeFilter} onValueChange={(v) => setDateRangeFilter(v as DateRangeFilter)}>
            <SelectTrigger className="w-[130px] h-7 text-xs">
              <CalendarRange className="size-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This week</SelectItem>
              <SelectItem value="month">This month</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort by */}
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'date' | 'name' | 'status')}>
            <SelectTrigger className="w-[120px] h-7 text-xs">
              <ArrowUpDown className="size-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>

          {/* Bulk actions toggle */}
          {viewMode === 'list' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setBulkMode(!bulkMode); if (bulkMode) { setSelectedIds(new Set()); } }}
              className={`h-7 text-xs gap-1.5 ${bulkMode ? 'border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400' : ''}`}
            >
              {bulkMode ? <CheckSquare className="size-3.5" /> : <Square className="size-3.5" />}
              {bulkMode ? 'Done' : 'Select'}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Bulk action buttons */}
          {bulkMode && selectedIds.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{selectedIds.size} selected</span>
              <Button
                variant="outline"
                size="sm"
                onClick={selectAll}
                className="h-7 text-xs"
              >
                Select all
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearSelection}
                className="h-7 text-xs"
              >
                Clear
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkCancel}
                className="h-7 text-xs gap-1.5"
              >
                <Trash2 className="size-3.5" />
                Cancel ({selectedIds.size})
              </Button>
            </div>
          )}

          {/* Export button */}
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              if (!userId) return;
              setExporting(true);
              try {
                await exportToCSVFromServer(userId);
                toast.success('Bookings exported to CSV');
              } catch {
                toast.error('Failed to export bookings');
              } finally {
                setExporting(false);
              }
            }}
            className="h-7 text-xs gap-1.5 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 hover:border-emerald-300 dark:hover:border-emerald-700 hover:text-emerald-700 dark:hover:text-emerald-400 shadow-sm"
            disabled={exporting || filteredBookings.length === 0}
          >
            {exporting ? (
              <motion.div
                className="size-3.5 rounded-full border-2 border-emerald-300 dark:border-emerald-700 border-t-emerald-600 dark:border-t-emerald-400"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <Download className="size-3.5" />
            )}
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        </div>
      </div>

      {/* ── Calendar View ──────────────────────────────────────────────── */}
      {viewMode === 'calendar' && (
        <CalendarView
          bookings={filteredBookings}
          onBookingClick={(id) => navigateToBooking(id)}
        />
      )}

      {/* ── List View with Tabs ─────────────────────────────────────────── */}
      {viewMode === 'list' && (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="upcoming" className="gap-1.5">
              <Timer className="size-3.5" />
              Upcoming
              {bookings.filter((b) => isAfter(parseISO(b.startTime), new Date()) && b.status !== 'cancelled').length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 min-w-5 text-xs px-1.5">
                  {bookings.filter((b) => isAfter(parseISO(b.startTime), new Date()) && b.status !== 'cancelled').length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="past" className="gap-1.5">
              <Calendar className="size-3.5" />
              Past
            </TabsTrigger>
            <TabsTrigger value="cancelled" className="gap-1.5">
              <XCircle className="size-3.5" />
              Cancelled
            </TabsTrigger>
          </TabsList>

          {['upcoming', 'past', 'cancelled'].map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-4">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <BookingCardSkeleton key={i} />
                  ))}
                </div>
              ) : paginatedBookings.length === 0 ? (
                <EmptyState tab={tab} />
              ) : (
                <>
                  <AnimatePresence mode="popLayout">
                    <div className="space-y-3">
                      {paginatedBookings.map((booking) => (
                        <BookingCard
                          key={booking.id}
                          booking={booking}
                          onViewDetails={() => navigateToBooking(booking.id)}
                          onCancel={() => handleCancelBooking(booking.id)}
                          selected={selectedIds.has(booking.id)}
                          onToggleSelect={() => toggleSelect(booking.id)}
                          showCheckbox={bulkMode}
                        />
                      ))}
                    </div>
                  </AnimatePresence>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-6">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page === 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="transition-all duration-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:text-emerald-700 dark:hover:text-emerald-400 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page === totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="transition-all duration-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:text-emerald-700 dark:hover:text-emerald-400 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
