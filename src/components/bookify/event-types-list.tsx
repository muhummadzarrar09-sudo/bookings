'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  Files,
  Clock,
  MapPin,
  Link2,
  GripVertical,
  CalendarPlus,
  Eye,
  Users,
  ArrowUpDown,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAppStore } from '@/lib/store';
import {
  getEventTypes,
  updateEventType,
  deleteEventType,
  createEventType,
  getBookings,
} from '@/lib/api';
import type { EventType } from '@/lib/types';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// ── Helpers ────────────────────────────────────────────────────────────────────

const LOCATION_LABELS: Record<string, string> = {
  'in-person': 'In-person meeting',
  phone: 'Phone call',
  'google-meet': 'Google Meet',
  zoom: 'Zoom',
  'microsoft-teams': 'Microsoft Teams',
  custom: 'Custom',
};

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
}

function slugToUrl(slug: string): string {
  return `bookify.com/alex-johnson/${slug}`;
}

// ── Skeleton Loader ────────────────────────────────────────────────────────────

function EventTypesListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <div className="flex items-stretch">
            <div className="w-1.5 shrink-0 skeleton-shimmer rounded-l-xl" />
            <div className="flex-1 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-6 w-48 rounded skeleton-shimmer" />
                <div className="h-5 w-10 rounded skeleton-shimmer" />
              </div>
              <div className="h-4 w-32 rounded skeleton-shimmer" />
              <div className="h-4 w-64 rounded skeleton-shimmer" />
              <div className="h-4 w-52 rounded skeleton-shimmer" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative flex flex-col items-center justify-center py-24 text-center overflow-hidden rounded-2xl"
    >
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-violet-50/30 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-violet-950/10" />
      <div className="absolute inset-0 noise-overlay" />
      {/* Decorative floating orbs */}
      <div className="absolute top-8 left-1/4 size-10 rounded-full bg-emerald-200/40 dark:bg-emerald-800/20 blur-sm animate-float" />
      <div className="absolute bottom-10 right-1/4 size-8 rounded-full bg-teal-200/40 dark:bg-teal-800/20 blur-sm animate-float" style={{ animationDelay: '1s' }} />
      <div className="absolute top-1/2 right-6 size-5 rounded-full bg-violet-200/30 dark:bg-violet-800/15 blur-sm animate-float" style={{ animationDelay: '2s' }} />

      <div className="relative z-10">
        <div className="mx-auto mb-6 flex size-24 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/40 shadow-xl shadow-emerald-200/30 dark:shadow-emerald-900/30 animate-float">
          <CalendarPlus className="size-12 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">
          Create your first event type
        </h3>
        <p className="text-muted-foreground max-w-md mb-8 leading-relaxed">
          Event types let you define different meetings you offer. Set the
          duration, location, and availability for each one.
        </p>
        <Button
          onClick={onCreate}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-200/40 dark:shadow-emerald-900/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Event Type
        </Button>
      </div>
    </motion.div>
  );
}

// ── Event Type Card ────────────────────────────────────────────────────────────

function EventTypeCard({
  eventType,
  onEdit,
  onDelete,
  onToggle,
  onDuplicate,
  onBook,
  onView,
  bookingCount,
}: {
  eventType: EventType;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
  onDuplicate: (eventType: EventType) => void;
  onBook: (slug: string) => void;
  onView: (slug: string) => void;
  bookingCount: number;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const bookingUrl = slugToUrl(eventType.slug);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://${bookingUrl}`);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Failed to copy link');
    }
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="overflow-hidden group transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 dark:hover:shadow-emerald-500/10 border border-transparent hover:border-emerald-200/50 dark:hover:border-emerald-700/50 card-glow">
          <div className="flex items-stretch">
            {/* Gradient color indicator */}
            <div
              className="w-1.5 shrink-0 rounded-l-xl transition-all duration-200 group-hover:w-2 group-hover:shadow-[0_0_8px]"
              style={{
                background: `linear-gradient(to bottom, ${eventType.color}, ${eventType.color}90, ${eventType.color}40)`,
                boxShadow: undefined,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 12px ${eventType.color}40`; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
            />

            <div className="flex-1">
              <CardHeader className="pb-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="mt-1 cursor-grab text-muted-foreground/20 hover:text-muted-foreground/60 transition-all duration-200 hidden sm:block hover:scale-110">
                      <GripVertical className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-lg leading-tight">
                          {eventType.title}
                        </CardTitle>
                        {eventType.secret && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          >
                            Secret
                          </Badge>
                        )}
                        {!eventType.active && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-muted text-muted-foreground dark:bg-slate-800 dark:text-slate-400"
                          >
                            Inactive
                          </Badge>
                        )}
                        {/* Booking count badge */}
                        <Badge
                          variant="secondary"
                          className="text-xs bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 gap-1"
                        >
                          <Users className="size-3" />
                          {bookingCount} {bookingCount === 1 ? 'booking' : 'bookings'}
                        </Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(eventType.duration)}
                        </span>
                        {eventType.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {LOCATION_LABELS[eventType.location] ?? eventType.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* View button */}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-110 active:scale-95"
                            onClick={() => onView(eventType.slug)}
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">View booking page</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>View booking page</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div>
                            <Switch
                              checked={eventType.active}
                              onCheckedChange={(checked) =>
                                onToggle(eventType.id, checked)
                              }
                              className="data-[state=checked]:bg-emerald-500 transition-transform duration-200"
                            />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {eventType.active ? 'Deactivate' : 'Activate'}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all duration-200 hover:scale-110 active:scale-95"
                      onClick={() => onEdit(eventType.id)}
                    >
                      <Pencil className="h-4 w-4" />
                      <span className="sr-only">Edit</span>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-110 active:scale-95"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">More options</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => onView(eventType.slug)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Booking Page
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(eventType.id)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDuplicate(eventType)}
                        >
                          <Files className="mr-2 h-4 w-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteOpen(true)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-2 pb-4">
                {eventType.description && (
                  <p className="text-[15px] leading-relaxed text-muted-foreground line-clamp-2 mb-3">
                    {eventType.description}
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => onBook(eventType.slug)}
                    className="inline-flex items-center gap-1.5 text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors group/link"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[240px]">{bookingUrl}</span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground"
                    onClick={handleCopyLink}
                  >
                    <Copy className="h-3 w-3" />
                    <span className="sr-only">Copy link</span>
                  </Button>
                </div>
              </CardContent>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete event type?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{eventType.title}&rdquo; and
              all associated booking data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                onDelete(eventType.id);
                setDeleteOpen(false);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function EventTypesList() {
  const queryClient = useQueryClient();
  const { navigateToEventType, navigateToBookingPage, userId } = useAppStore();

  // Sort and filter state
  const [sortBy, setSortBy] = useState<string>('custom');
  const [filterBy, setFilterBy] = useState<string>('all');

  // Fetch event types
  const {
    data: eventTypes = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['event-types', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  // Fetch bookings for counting
  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', userId],
    queryFn: () => getBookings({ hostId: userId! }),
    enabled: !!userId,
  });

  // Compute booking counts per event type
  const bookingCounts = new Map<string, number>();
  for (const booking of bookings) {
    const count = bookingCounts.get(booking.eventTypeId) ?? 0;
    bookingCounts.set(booking.eventTypeId, count + 1);
  }

  // Toggle active mutation
  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      updateEventType(id, { active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type updated');
    },
    onError: () => {
      toast.error('Failed to update event type');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEventType(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type deleted');
    },
    onError: () => {
      toast.error('Failed to delete event type');
    },
  });

  // Duplicate mutation
  const duplicateMutation = useMutation({
    mutationFn: (data: Partial<EventType> & { userId: string }) =>
      createEventType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type duplicated');
    },
    onError: () => {
      toast.error('Failed to duplicate event type');
    },
  });

  const handleToggle = (id: string, active: boolean) => {
    toggleMutation.mutate({ id, active });
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleDuplicate = (eventType: EventType) => {
    duplicateMutation.mutate({
      userId: userId!,
      title: `${eventType.title} (Copy)`,
      slug: `${eventType.slug}-copy`,
      description: eventType.description,
      duration: eventType.duration,
      color: eventType.color,
      location: eventType.location,
      locationUrl: eventType.locationUrl,
      minNotice: eventType.minNotice,
      maxBookings: eventType.maxBookings,
      secret: eventType.secret,
      active: true,
    });
  };

  // Apply filter
  const filteredEventTypes = eventTypes.filter((et) => {
    if (filterBy === 'active') return et.active;
    if (filterBy === 'inactive') return !et.active;
    return true; // 'all'
  });

  // Apply sort
  const sortedEventTypes = [...filteredEventTypes].sort((a, b) => {
    switch (sortBy) {
      case 'duration':
        return a.duration - b.duration;
      case 'name':
        return a.title.localeCompare(b.title);
      case 'bookings':
        return (bookingCounts.get(b.id) ?? 0) - (bookingCounts.get(a.id) ?? 0);
      case 'custom':
      default:
        return a.position - b.position;
    }
  });

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Event Types</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create events to share for people to book on your calendar.
          </p>
        </div>
        <Button
          onClick={() => navigateToEventType(null)}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm shadow-emerald-200/40 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
        >
          <Plus className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">New Event Type</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      {/* Sort & Filter Bar */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-2">
          <ArrowUpDown className="size-4 text-muted-foreground" />
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px] h-8 text-xs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="custom">Custom order</SelectItem>
              <SelectItem value="duration">Duration</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="bookings">Bookings count</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <Select value={filterBy} onValueChange={setFilterBy}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <EventTypesListSkeleton />
      ) : isError ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <p className="text-destructive font-medium">
            Failed to load event types
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Please try again later.
          </p>
        </motion.div>
      ) : sortedEventTypes.length === 0 ? (
        <EmptyState onCreate={() => navigateToEventType(null)} />
      ) : (
        <AnimatePresence mode="popLayout">
          <div className="space-y-4">
            {sortedEventTypes.map((eventType) => (
              <EventTypeCard
                key={eventType.id}
                eventType={eventType}
                onEdit={(id) => navigateToEventType(id)}
                onDelete={handleDelete}
                onToggle={handleToggle}
                onDuplicate={handleDuplicate}
                onBook={(slug) => navigateToBookingPage(slug)}
                onView={(slug) => navigateToBookingPage(slug)}
                bookingCount={bookingCounts.get(eventType.id) ?? 0}
              />
            ))}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
