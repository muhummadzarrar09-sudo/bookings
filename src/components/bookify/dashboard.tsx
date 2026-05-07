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
  Copy,
  Check,
  QrCode,
  ExternalLink,
  Activity,
  UserPlus,
  CircleDot,
  XCircle,
  ChevronRight,
  Home,
  BarChart3,
  Zap,
  Flame,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { format, isThisWeek, isToday, isTomorrow, parseISO, startOfWeek, addDays, getDay } from 'date-fns';
import { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { getEventTypes, getBookings, getUser, seedDatabase } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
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

function useAnimatedCounter(target: number, duration = 1200) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const startTime = performance.now();
    const startVal = 0;
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.round(startVal + (target - startVal) * eased);
      setCount(current);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);

  return count;
}

function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  color,
  trend,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  subtitle: string;
  color: string;
  trend?: { value: number; label: string };
}) {
  const animatedValue = useAnimatedCounter(value);
  return (
    <motion.div variants={item}>
      <Card className="relative overflow-hidden border-0 bg-card/80 backdrop-blur-sm shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1 group card-glow">
        <div className="absolute inset-0 opacity-[0.04]" style={{ background: `radial-gradient(circle at top right, ${color}, transparent 70%)` }} />
        {/* Subtle gradient overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardContent className="relative p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="mt-1 text-3xl font-bold tracking-tight">{animatedValue}</p>
              <div className="mt-1.5 flex items-center gap-2">
                {trend && (
                  <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${trend.value >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
                  </span>
                )}
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              </div>
            </div>
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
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
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25',
    },
    cancelled: {
      label: 'Cancelled',
      className: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-50 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/25',
    },
    pending: {
      label: 'Pending',
      className: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/25',
    },
  };
  const c = config[status];
  return (
    <Badge variant="outline" className={`text-[11px] font-medium ${c.className}`}>
      {c.label}
    </Badge>
  );
}

// ── Time Group Label ──────────────────────────────────────────────────────────

function TimeGroupLabel({ label, color }: { label: string; color: string }) {
  return (
    <div className="flex items-center gap-2 py-2">
      <span
        className="inline-block size-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>
        {label}
      </span>
      <div className="h-px flex-1 bg-border" />
    </div>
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
      className="group flex w-full items-center gap-4 rounded-xl p-3.5 text-left transition-all duration-200 hover:bg-muted/60 hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.99]"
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
      className="group flex items-center gap-4 rounded-xl border bg-card p-4 text-left transition-all duration-300 hover:shadow-lg hover:border-emerald-200 dark:hover:border-emerald-800/50 active:scale-[0.99]"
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

// ── Animated SVG Empty State ────────────────────────────────────────────────

function AnimatedEmptySVG() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="mx-auto mb-4">
      {/* Calendar body */}
      <motion.rect
        x="20" y="30" width="80" height="70" rx="8"
        fill="currentColor" className="text-emerald-100 dark:text-emerald-900/50"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      />
      {/* Calendar header */}
      <motion.rect
        x="20" y="30" width="80" height="22" rx="8"
        fill="currentColor" className="text-emerald-500"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        style={{ transformOrigin: 'left' }}
      />
      {/* Calendar hooks */}
      <motion.rect x="38" y="24" width="4" height="14" rx="2" fill="currentColor" className="text-emerald-700 dark:text-emerald-300"
        initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.2 }} style={{ transformOrigin: 'bottom' }} />
      <motion.rect x="78" y="24" width="4" height="14" rx="2" fill="currentColor" className="text-emerald-700 dark:text-emerald-300"
        initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.25 }} style={{ transformOrigin: 'bottom' }} />
      {/* Calendar grid dots */}
      {[35, 50, 65, 80].map((x, i) =>
        [42, 56, 70, 84].map((y, j) => (
          <motion.circle
            key={`${x}-${y}`}
            cx={x} cy={y} r="3"
            fill="currentColor" className="text-emerald-300 dark:text-emerald-700"
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.4 + (i * 4 + j) * 0.03, type: 'spring', stiffness: 300, damping: 20 }}
          />
        ))
      )}
      {/* Floating sparkles */}
      <motion.circle cx="10" cy="20" r="3" fill="#10B981"
        animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity, delay: 0 }} />
      <motion.circle cx="108" cy="50" r="2" fill="#14B8A6"
        animate={{ y: [0, -4, 0], opacity: [0.4, 0.9, 0.4] }}
        transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }} />
      <motion.circle cx="15" cy="90" r="2.5" fill="#F59E0B"
        animate={{ y: [0, -6, 0], opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 3, repeat: Infinity, delay: 1 }} />
    </svg>
  );
}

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
      className="relative flex flex-col items-center justify-center rounded-2xl py-10 text-center overflow-hidden"
    >
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-violet-50/30 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-violet-950/10" />
      <div className="absolute inset-0 noise-overlay" />

      <div className="relative z-10">
        <AnimatedEmptySVG />
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="mt-2 max-w-[280px] text-sm text-muted-foreground leading-relaxed">{description}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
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
            <div className="h-4 w-24 rounded skeleton-shimmer" />
            <div className="h-8 w-12 rounded skeleton-shimmer" />
            <div className="h-3 w-20 rounded skeleton-shimmer" />
          </div>
          <div className="size-11 rounded-xl skeleton-shimmer" />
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

// ── Booking Link Card ────────────────────────────────────────────────────────

function BookingLinkCard({ userSlug }: { userSlug: string }) {
  const [copied, setCopied] = useState(false);
  const { navigateToBookingPage, userId } = useAppStore();
  const publicLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/${userSlug}`;

  const { data: eventTypes } = useQuery({
    queryKey: ['eventTypes', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // silently fail
    }
  };

  const handlePreview = () => {
    const firstActive = eventTypes?.find((et) => et.active);
    if (firstActive) navigateToBookingPage(firstActive.slug);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.4 }}
    >
      <Card className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-shadow duration-300">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            {/* QR Code Placeholder */}
            <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-800/80 border border-slate-200/80 dark:border-slate-700/50 transition-transform duration-300 hover:scale-105">
              <div className="flex flex-col items-center gap-0.5">
                <QrCode className="size-8 text-slate-400 dark:text-slate-500" />
                <span className="text-[8px] font-medium text-slate-400 dark:text-slate-500">QR CODE</span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold">Your Booking Link</h3>
                <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50 text-[10px] font-semibold px-1.5 relative">
                  <span className="relative flex h-2 w-2 mr-1">
                    <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                  </span>
                  LIVE
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Share this link to let others book time with you
              </p>

              <div className="mt-3 flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 border border-border/50">
                <Link2Icon className="size-3.5 shrink-0 text-emerald-500" />
                <span className="flex-1 truncate text-xs font-medium text-foreground">
                  {publicLink}
                </span>
                <button
                  onClick={handleCopy}
                  className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-emerald-600"
                >
                  {copied ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-800"
                  onClick={handleCopy}
                >
                  <Copy className="size-3" />
                  Copy Link
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-800"
                  onClick={handlePreview}
                >
                  <ExternalLink className="size-3" />
                  Preview
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Link2Icon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

// ── Recent Activity Timeline ─────────────────────────────────────────────────

interface ActivityItem {
  id: string;
  type: 'booking_created' | 'booking_confirmed' | 'booking_cancelled';
  title: string;
  description: string;
  time: string;
  color: string;
}

function RecentActivityTimeline({ bookings }: { bookings: Booking[] }) {
  // Build activity from recent bookings (mock-style, based on real data)
  const activities: ActivityItem[] = bookings
    .slice(0, 5)
    .flatMap((b) => {
      const start = parseISO(b.startTime);
      const color = b.eventType?.color ?? '#10B981';
      const items: ActivityItem[] = [
        {
          id: `${b.id}-created`,
          type: 'booking_created',
          title: `New booking with ${b.inviteeName}`,
          description: `${b.eventType?.title ?? 'Event'} • ${format(start, 'MMM d, h:mm a')}`,
          time: format(parseISO(b.createdAt), 'MMM d, h:mm a'),
          color,
        },
      ];
      if (b.status === 'confirmed') {
        items.push({
          id: `${b.id}-confirmed`,
          type: 'booking_confirmed',
          title: `Confirmed with ${b.inviteeName}`,
          description: `${b.eventType?.title ?? 'Event'} confirmed`,
          time: format(parseISO(b.updatedAt), 'MMM d, h:mm a'),
          color: '#10B981',
        });
      }
      if (b.status === 'cancelled') {
        items.push({
          id: `${b.id}-cancelled`,
          type: 'booking_cancelled',
          title: `Cancelled with ${b.inviteeName}`,
          description: `${b.eventType?.title ?? 'Event'} was cancelled`,
          time: format(parseISO(b.updatedAt), 'MMM d, h:mm a'),
          color: '#EF4444',
        });
      }
      return items;
    })
    .slice(0, 6);

  const iconMap = {
    booking_created: UserPlus,
    booking_confirmed: CircleDot,
    booking_cancelled: XCircle,
  };

  return (
    <Card className="border-0 shadow-sm card-glow hover:shadow-md transition-shadow duration-300">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-500/15">
            <Activity className="size-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Latest booking activity
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {activities.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Activity className="size-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No recent activity</p>
          </div>
        ) : (
          <div className="relative">
            {activities.map((activity, i) => {
              const Icon = iconMap[activity.type];
              return (
                <div key={activity.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {/* Timeline line */}
                  {i < activities.length - 1 && (
                    <div className="absolute left-[11px] top-6 bottom-0 w-px bg-border" />
                  )}
                  {/* Icon dot */}
                  <div
                    className="relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-background shadow-sm"
                    style={{ backgroundColor: `${activity.color}20` }}
                  >
                    <Icon
                      className="size-3"
                      style={{ color: activity.color }}
                    />
                  </div>
                  {/* Content */}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-sm font-medium leading-tight">{activity.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {activity.description}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground/70 pt-0.5">
                    {activity.time}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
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

  const allBookingsSorted = [...(bookings ?? [])].sort(
    (a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime(),
  );

  const nextFiveBookings = upcomingBookings
    .sort((a, b) => parseISO(a.startTime).getTime() - parseISO(b.startTime).getTime())
    .slice(0, 8);

  // Group bookings by time period
  const todayBookings = nextFiveBookings.filter((b) => isToday(parseISO(b.startTime)));
  const tomorrowBookings = nextFiveBookings.filter((b) => isTomorrow(parseISO(b.startTime)));
  const thisWeekOtherBookings = nextFiveBookings.filter(
    (b) =>
      !isToday(parseISO(b.startTime)) &&
      !isTomorrow(parseISO(b.startTime)) &&
      isThisWeek(parseISO(b.startTime)),
  );
  const laterBookings = nextFiveBookings.filter(
    (b) =>
      !isToday(parseISO(b.startTime)) &&
      !isTomorrow(parseISO(b.startTime)) &&
      !isThisWeek(parseISO(b.startTime)),
  );

  const today = new Date();
  const userSlug = user?.slug ?? 'alex-johnson';

  // ── Quick Stats ─────────────────────────────────────────────────────────
  const quickStats = (() => {
    const all = bookings ?? [];
    const totalBookings = all.length;
    const avgDuration = eventTypes?.length
      ? Math.round(eventTypes.reduce((sum, et) => sum + et.duration, 0) / eventTypes.length)
      : 0;
    // Find top day of week for bookings
    const dayCounts: Record<number, number> = {};
    for (const b of all) {
      const day = getDay(parseISO(b.startTime));
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    }
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const topDay = Object.keys(dayCounts).length > 0
      ? dayNames[Number(Object.entries(dayCounts).sort(([,a],[,b]) => b - a)[0][0])]
      : 'No data';
    return { totalBookings, avgDuration, topDay };
  })();

  // ── Today's Schedule ─────────────────────────────────────────────────────
  const todayScheduleBookings = ((bookings ?? [])
    .filter((b) => isToday(parseISO(b.startTime)) && b.status !== 'cancelled')
    .sort((a, b) => a.startTime.localeCompare(b.startTime)));

  // ── Weekly Heatmap ─────────────────────────────────────────────────────
  const weeklyHeatmap = (() => {
    const weekStart = startOfWeek(today, { weekStartsOn: 0 });
    const days = Array.from({ length: 7 }).map((_, i) => {
      const date = addDays(weekStart, i);
      const dateKey = format(date, 'yyyy-MM-dd');
      const count = (bookings ?? []).filter(
        (b) => format(parseISO(b.startTime), 'yyyy-MM-dd') === dateKey && b.status !== 'cancelled'
      ).length;
      return { date, dateKey, count, isToday: isToday(date) };
    });
    const maxCount = Math.max(...days.map((d) => d.count), 1);
    return { days, maxCount };
  })();

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Gradient mesh background */}
      <div className="absolute inset-0 -z-10 noise-overlay">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-emerald-50/30 dark:to-emerald-950/20" />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-emerald-100/40 dark:bg-emerald-900/20 blur-3xl" />
        <div className="absolute top-1/3 -left-20 h-72 w-72 rounded-full bg-teal-100/30 dark:bg-teal-900/15 blur-3xl" />
        <div className="absolute -bottom-20 right-1/4 h-64 w-64 rounded-full bg-violet-100/20 dark:bg-violet-900/10 blur-3xl" />
        <div className="absolute top-1/2 right-1/3 h-48 w-48 rounded-full bg-amber-100/15 dark:bg-amber-900/10 blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 h-56 w-56 rounded-full bg-emerald-100/10 dark:bg-emerald-900/5 blur-3xl" />
      </div>

      <ScrollArea className="h-screen">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground"
          >
            <Home className="size-3.5" />
            <ChevronRight className="size-3" />
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Dashboard</span>
          </motion.div>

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
                      <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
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
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm shadow-emerald-200 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
                >
                  <CalendarPlus className="size-4" />
                  New Event Type
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Quick Stats Summary Bar */}
          {!bookingsLoading && !eventTypesLoading && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mb-6 flex flex-wrap items-center gap-4 rounded-xl bg-card/60 backdrop-blur-sm border border-border/50 px-4 py-3"
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="size-4 text-emerald-500" />
                <span className="text-xs font-medium text-muted-foreground">Total:</span>
                <span className="text-sm font-bold text-foreground">{quickStats.totalBookings}</span>
              </div>
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-teal-500" />
                <span className="text-xs font-medium text-muted-foreground">Avg Duration:</span>
                <span className="text-sm font-bold text-foreground">{quickStats.avgDuration}m</span>
              </div>
              <Separator orientation="vertical" className="h-4" />
              <div className="flex items-center gap-2">
                <Flame className="size-4 text-amber-500" />
                <span className="text-xs font-medium text-muted-foreground">Top Day:</span>
                <span className="text-sm font-bold text-foreground">{quickStats.topDay}</span>
              </div>
            </motion.div>
          )}

          {/* Weekly Heatmap + Today's Schedule */}
          <div className="mb-6 grid gap-4 lg:grid-cols-2">
            {/* Weekly Heatmap Mini Calendar */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-300">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="size-4 text-amber-500" />
                    <p className="text-sm font-semibold text-foreground">Weekly Heatmap</p>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {weeklyHeatmap.days.map(({ date, count, isToday: isTodayDate }) => {
                      const intensity = count / weeklyHeatmap.maxCount;
                      const bgOpacity = Math.max(intensity * 0.6, 0.05);
                      return (
                        <div key={format(date, 'yyyy-MM-dd')} className="flex flex-col items-center gap-1">
                          <span className={`text-[10px] font-medium ${isTodayDate ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                            {format(date, 'EEE')}
                          </span>
                          <div
                            className={`size-8 rounded-md flex items-center justify-center text-xs font-semibold transition-all duration-300 ${
                              isTodayDate ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-background' : ''
                            }`}
                            style={{
                              backgroundColor: `rgba(16, 185, 129, ${bgOpacity})`,
                              color: intensity > 0.3 ? '#fff' : undefined,
                            }}
                          >
                            {format(date, 'd')}
                          </div>
                          {count > 0 && (
                            <span className="text-[9px] font-medium text-emerald-600 dark:text-emerald-400">{count}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Today's Schedule Timeline */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.4 }}
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-300">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="size-4 text-emerald-500" />
                      <p className="text-sm font-semibold text-foreground">Today's Schedule</p>
                    </div>
                    {todayScheduleBookings.length > 0 && (
                      <Badge variant="secondary" className="text-[10px]">{todayScheduleBookings.length}</Badge>
                    )}
                  </div>
                  {todayScheduleBookings.length === 0 ? (
                    <div className="flex flex-col items-center py-4 text-center">
                      <p className="text-xs text-muted-foreground">No bookings today</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1">Enjoy your free day!</p>
                    </div>
                  ) : (
                    <div className="relative space-y-2">
                      {todayScheduleBookings.map((b, i) => {
                        const start = parseISO(b.startTime);
                        const end = parseISO(b.endTime);
                        const color = b.eventType?.color ?? '#10B981';
                        return (
                          <div key={b.id} className="relative flex gap-3">
                            {/* Timeline line */}
                            {i < todayScheduleBookings.length - 1 && (
                              <div className="absolute left-[7px] top-5 bottom-0 w-px bg-border" />
                            )}
                            {/* Dot */}
                            <div className="relative z-10 mt-1.5 size-4 shrink-0 rounded-full border-2 border-background" style={{ backgroundColor: `${color}30` }}>
                              <div className="absolute inset-1 rounded-full" style={{ backgroundColor: color }} />
                            </div>
                            {/* Content */}
                            <button
                              onClick={() => navigateToBooking(b.id)}
                              className="flex-1 text-left rounded-lg p-2 -m-1 hover:bg-muted/50 transition-colors"
                            >
                              <p className="text-xs font-semibold text-foreground truncate">{b.eventType?.title ?? 'Event'}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {format(start, 'h:mm a')} – {format(end, 'h:mm a')}
                              </p>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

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
                  trend={{ value: 12, label: 'vs last week' }}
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
                  trend={{ value: 8, label: 'vs last week' }}
                />
              </>
            )}
          </motion.div>

          {/* Quick Actions + Booking Link Row */}
          <div className="mb-8 grid gap-4 lg:grid-cols-2">
            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-300 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 overflow-hidden relative">
                <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-200/30 dark:bg-emerald-800/20 blur-xl" />
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between relative">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/50">
                      <Sparkles className="size-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">Quick Actions</p>
                      <p className="text-xs text-emerald-700/70 dark:text-emerald-300/70">
                        Create events or manage your schedule
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateToEventType(null)}
                      className="border-emerald-200 bg-white dark:bg-background text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-800"
                    >
                      <CalendarPlus className="size-3.5" />
                      New Event Type
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setView('bookings')}
                      className="border-emerald-200 bg-white dark:bg-background text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-800"
                    >
                      <Users className="size-3.5" />
                      View Bookings
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Booking Link Card */}
            <BookingLinkCard userSlug={userSlug} />
          </div>

          {/* Main Content: Bookings + Event Types */}
          <div className="grid gap-8 lg:grid-cols-5">
            {/* Upcoming Bookings */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="lg:col-span-3"
            >
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-300">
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
                      className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                    >
                      View all
                      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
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
                          className="border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                        >
                          <CalendarPlus className="size-3.5" />
                          Create an event type
                        </Button>
                      }
                    />
                  ) : (
                    <ScrollArea className="max-h-[520px]">
                      <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="space-y-0.5"
                      >
                        {/* Today */}
                        {todayBookings.length > 0 && (
                          <>
                            <TimeGroupLabel label="Today" color="#10B981" />
                            {todayBookings.map((booking) => (
                              <BookingRow
                                key={booking.id}
                                booking={booking}
                                onClick={() => navigateToBooking(booking.id)}
                              />
                            ))}
                          </>
                        )}
                        {/* Tomorrow */}
                        {tomorrowBookings.length > 0 && (
                          <>
                            <TimeGroupLabel label="Tomorrow" color="#F59E0B" />
                            {tomorrowBookings.map((booking) => (
                              <BookingRow
                                key={booking.id}
                                booking={booking}
                                onClick={() => navigateToBooking(booking.id)}
                              />
                            ))}
                          </>
                        )}
                        {/* This Week */}
                        {thisWeekOtherBookings.length > 0 && (
                          <>
                            <TimeGroupLabel label="This Week" color="#8B5CF6" />
                            {thisWeekOtherBookings.map((booking) => (
                              <BookingRow
                                key={booking.id}
                                booking={booking}
                                onClick={() => navigateToBooking(booking.id)}
                              />
                            ))}
                          </>
                        )}
                        {/* Later */}
                        {laterBookings.length > 0 && (
                          <>
                            <TimeGroupLabel label="Later" color="#6B7280" />
                            {laterBookings.map((booking) => (
                              <BookingRow
                                key={booking.id}
                                booking={booking}
                                onClick={() => navigateToBooking(booking.id)}
                              />
                            ))}
                          </>
                        )}
                      </motion.div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Right Column: Event Types + Recent Activity */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.4 }}
              className="lg:col-span-2 flex flex-col gap-6"
            >
              {/* Event Types */}
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow duration-300">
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
                      className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                    >
                      View all
                      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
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
                          className="border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                        >
                          <CalendarPlus className="size-3.5" />
                          Create event type
                        </Button>
                      }
                    />
                  ) : (
                    <ScrollArea className="max-h-[260px]">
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

              {/* Recent Activity Timeline */}
              <RecentActivityTimeline bookings={allBookingsSorted} />
            </motion.div>
          </div>

          {/* Footer spacer */}
          <div className="h-8" />
        </div>
      </ScrollArea>
    </div>
  );
}
