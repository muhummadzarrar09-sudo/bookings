'use client';

import { motion } from 'framer-motion';
import {
  CalendarPlus,
  CalendarCheck,
  Clock,
  Users,
  TrendingUp,
  ArrowRight,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format, isThisWeek, parseISO } from 'date-fns';
import { useAppStore } from '@/lib/store';
import { getEventTypes, getBookings, getUser, seedDatabase } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Booking, EventType } from '@/lib/types';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } },
};

// ── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  color,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  subtitle: string;
  color: string;
}) {
  return (
    <motion.div variants={item}>
      <Card className="relative overflow-hidden border-0 shadow-sm transition-shadow hover:shadow-md">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="mt-1 text-3xl font-bold tracking-tight">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
            </div>
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${color}15`, color }}
            >
              <Icon className="size-5" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Booking['status'] }) {
  const config = {
    confirmed: {
      label: 'Confirmed',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50',
    },
    cancelled: {
      label: 'Cancelled',
      className: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-50',
    },
    pending: {
      label: 'Pending',
      className: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50',
    },
  };
  const c = config[status];
  return (
    <Badge variant="outline" className={`text-[11px] font-medium ${c.className}`}>
      {c.label}
    </Badge>
  );
}

// ── Booking Row ──────────────────────────────────────────────────────────────

function BookingRow({ booking, onClick }: { booking: Booking; onClick: () => void }) {
  const start = parseISO(booking.startTime);
  const end = parseISO(booking.endTime);
  const colorDot = booking.eventType?.color ?? '#10B981';

  return (
    <motion.button
      variants={item}
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-xl p-3.5 text-left transition-colors hover:bg-muted/60"
    >
      {/* Date block */}
      <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-muted/50 py-2">
        <span className="text-[11px] font-medium uppercase text-muted-foreground">
          {format(start, 'MMM')}
        </span>
        <span className="text-xl font-bold leading-tight">{format(start, 'd')}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: colorDot }}
          />
          <span className="truncate text-sm font-medium">
            {booking.eventType?.title ?? 'Event'}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
          <span>{format(start, 'h:mm a')}</span>
          <span>–</span>
          <span>{format(end, 'h:mm a')}</span>
          <span className="text-muted-foreground/60">•</span>
          <span className="truncate">{booking.inviteeName}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <StatusBadge status={booking.status} />
        <ArrowRight className="size-4 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground" />
      </div>
    </motion.button>
  );
}

// ── Event Type Mini Card ─────────────────────────────────────────────────────

function EventTypeCard({ eventType, onClick }: { eventType: EventType; onClick: () => void }) {
  return (
    <motion.button
      variants={item}
      onClick={onClick}
      className="group flex items-center gap-4 rounded-xl border bg-card p-4 text-left transition-all hover:shadow-md hover:border-emerald-200"
    >
      <span
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: eventType.color }}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium group-hover:text-emerald-600 transition-colors">
          {eventType.title}
        </p>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3" />
          <span>{eventType.duration} min</span>
        </div>
      </div>
      <ArrowRight className="size-4 text-muted-foreground/0 transition-colors group-hover:text-emerald-500" />
    </motion.button>
  );
}

// ── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/15 py-12 text-center"
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
        <Icon className="size-7 text-muted-foreground/60" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-[260px] text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

// ── Loading Skeletons ────────────────────────────────────────────────────────

function StatSkeleton() {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="size-11 rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

function BookingSkeleton() {
  return (
    <div className="flex items-center gap-4 p-3.5">
      <Skeleton className="size-14 rounded-lg" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-56" />
      </div>
      <Skeleton className="h-5 w-20 rounded-full" />
    </div>
  );
}

function EventTypeSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-xl border p-4">
      <Skeleton className="size-3 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────────────────

export function BookifyDashboard() {
  const { navigateToEventType, navigateToBooking, setView } = useAppStore();

  // Seed the database first, then use the user from seed
  const { data: seedData } = useQuery({
    queryKey: ['seed'],
    queryFn: seedDatabase,
    staleTime: Infinity,
    retry: 2,
  });

  const userId = seedData?.id;

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId!),
    enabled: !!userId,
  });

  const { data: eventTypes, isLoading: eventTypesLoading } = useQuery({
    queryKey: ['eventTypes', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  const { data: bookings, isLoading: bookingsLoading } = useQuery({
    queryKey: ['bookings', userId],
    queryFn: () => getBookings({ hostId: userId! }),
    enabled: !!userId,
  });

  // Compute stats
  const upcomingBookings =
    bookings?.filter(
      (b) => b.status !== 'cancelled' && parseISO(b.startTime) > new Date(),
    ) ?? [];

  const thisWeekBookings =
    upcomingBookings.filter((b) => isThisWeek(parseISO(b.startTime))) ?? [];

  const nextFiveBookings = upcomingBookings
    .sort((a, b) => parseISO(a.startTime).getTime() - parseISO(b.startTime).getTime())
    .slice(0, 5);

  const today = new Date();

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      <ScrollArea className="h-screen">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {userLoading ? (
                    <Skeleton className="h-9 w-48" />
                  ) : (
                    <>
                      Welcome back,{' '}
                      <span className="text-emerald-600">
                        {user?.name?.split(' ')[0] ?? 'User'}
                      </span>{' '}
                      👋
                    </>
                  )}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {format(today, 'EEEE, MMMM d, yyyy')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => navigateToEventType(null)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                >
                  <CalendarPlus className="size-4" />
                  New Event Type
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Stats Grid */}
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {bookingsLoading || eventTypesLoading ? (
              <>
                <StatSkeleton />
                <StatSkeleton />
                <StatSkeleton />
              </>
            ) : (
              <>
                <StatCard
                  title="Upcoming Bookings"
                  value={upcomingBookings.length}
                  icon={CalendarCheck}
                  subtitle="Total scheduled ahead"
                  color="#10B981"
                />
                <StatCard
                  title="Event Types"
                  value={eventTypes?.length ?? 0}
                  icon={Clock}
                  subtitle="Active booking pages"
                  color="#8B5CF6"
                />
                <StatCard
                  title="This Week"
                  value={thisWeekBookings.length}
                  icon={TrendingUp}
                  subtitle="Bookings this week"
                  color="#F59E0B"
                />
              </>
            )}
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="mb-8"
          >
            <Card className="border-0 shadow-sm bg-gradient-to-r from-emerald-50 to-teal-50">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-100">
                    <Sparkles className="size-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Quick Actions</p>
                    <p className="text-xs text-emerald-700/70">
                      Create events or manage your schedule
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateToEventType(null)}
                    className="border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <CalendarPlus className="size-3.5" />
                    New Event Type
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setView('bookings')}
                    className="border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <Users className="size-3.5" />
                    View Bookings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Main Content: Bookings + Event Types */}
          <div className="grid gap-8 lg:grid-cols-5">
            {/* Upcoming Bookings */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="lg:col-span-3"
            >
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        Upcoming Bookings
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Your next scheduled meetings
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setView('bookings')}
                      className="text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                    >
                      View all
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-2">
                  {bookingsLoading ? (
                    <div className="space-y-1">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <BookingSkeleton key={i} />
                      ))}
                    </div>
                  ) : nextFiveBookings.length === 0 ? (
                    <EmptyState
                      icon={Calendar}
                      title="No upcoming bookings"
                      description="When someone books a meeting with you, it will appear here."
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigateToEventType(null)}
                          className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        >
                          <CalendarPlus className="size-3.5" />
                          Create an event type
                        </Button>
                      }
                    />
                  ) : (
                    <ScrollArea className="max-h-[420px]">
                      <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="space-y-0.5"
                      >
                        {nextFiveBookings.map((booking) => (
                          <BookingRow
                            key={booking.id}
                            booking={booking}
                            onClick={() => navigateToBooking(booking.id)}
                          />
                        ))}
                      </motion.div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Event Types */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.4 }}
              className="lg:col-span-2"
            >
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        Your Event Types
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Booking pages you offer
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setView('event-types')}
                      className="text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                    >
                      View all
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-2">
                  {eventTypesLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <EventTypeSkeleton key={i} />
                      ))}
                    </div>
                  ) : !eventTypes || eventTypes.length === 0 ? (
                    <EmptyState
                      icon={Clock}
                      title="No event types yet"
                      description="Create your first event type to start accepting bookings."
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigateToEventType(null)}
                          className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        >
                          <CalendarPlus className="size-3.5" />
                          Create event type
                        </Button>
                      }
                    />
                  ) : (
                    <ScrollArea className="max-h-[420px]">
                      <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="space-y-3"
                      >
                        {eventTypes.map((et) => (
                          <EventTypeCard
                            key={et.id}
                            eventType={et}
                            onClick={() => navigateToEventType(et.id)}
                          />
                        ))}
                      </motion.div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Footer spacer */}
          <div className="h-8" />
        </div>
      </ScrollArea>
    </div>
  );
}
