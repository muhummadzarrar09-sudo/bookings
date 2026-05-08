'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Zap,
  Timer,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppStore } from '@/lib/store';
import { getBookings, getEventTypes, getBookingStats } from '@/lib/api';
import type { EventType, BookingStats } from '@/lib/types';

// ── Color palette ──────────────────────────────────────────────────────────────
const CHART_COLORS = ['#10B981', '#14B8A6', '#8B5CF6', '#F59E0B', '#F43F5E'];
const STATUS_COLORS: Record<string, string> = {
  confirmed: '#10B981',
  cancelled: '#F43F5E',
  pending: '#F59E0B',
};

// ── Date range type ────────────────────────────────────────────────────────────
type DateRange = '7' | '30' | '90';

// Map DateRange to API period format
function toApiPeriod(range: DateRange): string {
  return `${range}d`;
}

// ── Animated counter hook ──────────────────────────────────────────────────────
function useAnimatedCounter(target: number, duration = 1200) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.round(start + (target - start) * eased);
      setCount(current);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return () => { start = target; };
  }, [target, duration]);
  return count;
}

// ── Stat Card ──────────────────────────────────────────────────────────────────
function StatCard({
  title,
  value,
  change,
  icon: Icon,
  gradient,
  delay = 0,
  suffix = '',
}: {
  title: string;
  value: number;
  change?: number;
  icon: React.ElementType;
  gradient: string;
  delay?: number;
  suffix?: string;
}) {
  const animatedValue = useAnimatedCounter(value);
  const isPositive = change !== undefined && change >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow gradient-border-glow">
        <div className={`absolute inset-0 ${gradient} opacity-[0.07]`} />
        <CardContent className="relative p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">{title}</p>
              <p className="text-3xl font-bold tracking-tight">
                {animatedValue}
                {suffix}
              </p>
              {change !== undefined && (
                <div className="flex items-center gap-1">
                  {isPositive ? (
                    <ArrowUpRight className="size-3.5 text-emerald-500" />
                  ) : (
                    <ArrowDownRight className="size-3.5 text-rose-500" />
                  )}
                  <span
                    className={`text-xs font-semibold ${
                      isPositive ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {Math.abs(change).toFixed(1)}%
                  </span>
                  <span className="text-xs text-muted-foreground">vs last period</span>
                </div>
              )}
            </div>
            <div
              className={`flex size-11 items-center justify-center rounded-xl ${gradient} shadow-sm`}
            >
              <Icon className="size-5 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────
function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border/50 bg-background/95 px-3 py-2 shadow-xl backdrop-blur-sm">
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────────
function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center text-muted-foreground">
      <BarChart3 className="mb-3 size-10 opacity-30" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

// ── Helper: date formatting ────────────────────────────────────────────────────
function formatDate(date: Date) {
  return date.toISOString().split('T')[0];
}

function getDaysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function AnalyticsDashboard() {
  const { userId } = useAppStore();
  const [dateRange, setDateRange] = useState<DateRange>('30');

  // Fetch booking stats from the dedicated API
  const { data: statsData, isLoading: statsLoading, isError: statsError } = useQuery({
    queryKey: ['booking-stats', userId, dateRange],
    queryFn: () => getBookingStats(userId!, toApiPeriod(dateRange)),
    enabled: !!userId,
  });

  // Fetch all bookings (fallback and for detailed chart data)
  const { data: bookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ['bookings-analytics', userId],
    queryFn: () => getBookings({ hostId: userId! }),
    enabled: !!userId,
  });

  // Fetch event types
  const { data: eventTypes = [], isLoading: eventTypesLoading } = useQuery({
    queryKey: ['event-types', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  const isLoading = bookingsLoading || eventTypesLoading || statsLoading;

  // ── Compute analytics data (client-side fallback) ─────────────────────────

  const filteredBookings = useMemo(() => {
    const cutoff = getDaysAgo(parseInt(dateRange));
    return bookings.filter((b) => new Date(b.createdAt) >= cutoff);
  }, [bookings, dateRange]);

  const previousPeriodBookings = useMemo(() => {
    const currentDays = parseInt(dateRange);
    const cutoff = getDaysAgo(currentDays * 2);
    const currentCutoff = getDaysAgo(currentDays);
    return bookings.filter((b) => {
      const d = new Date(b.createdAt);
      return d >= cutoff && d < currentCutoff;
    });
  }, [bookings, dateRange]);

  // ── Stats — prefer API, fall back to client computation ──────────────────

  const totalBookings = statsData?.totalBookings ?? filteredBookings.length;

  const previousTotal = previousPeriodBookings.length;
  const bookingsChange =
    previousTotal > 0
      ? ((totalBookings - previousTotal) / previousTotal) * 100
      : totalBookings > 0
        ? 100
        : 0;

  const confirmationRate = statsData?.confirmationRate ?? (
    filteredBookings.length > 0
      ? Math.round((filteredBookings.filter((b) => b.status === 'confirmed').length / filteredBookings.length) * 100)
      : 0
  );

  const previousConfirmed = previousPeriodBookings.filter(
    (b) => b.status === 'confirmed'
  ).length;
  const previousConfirmRate =
    previousTotal > 0 ? Math.round((previousConfirmed / previousTotal) * 100) : 0;
  const confirmRateChange =
    previousConfirmRate > 0
      ? confirmationRate - previousConfirmRate
      : confirmationRate > 0
        ? 100
        : 0;

  const clientAvgDuration = useMemo(() => {
    if (filteredBookings.length === 0) return 0;
    const totalMin = filteredBookings.reduce((acc, b) => {
      const start = new Date(b.startTime).getTime();
      const end = new Date(b.endTime).getTime();
      return acc + (end - start) / 60000;
    }, 0);
    return Math.round(totalMin / filteredBookings.length);
  }, [filteredBookings]);

  const clientTotalMinutesBooked = useMemo(() => {
    return filteredBookings
      .filter((b) => b.status === 'confirmed' || b.status === 'pending')
      .reduce((acc, b) => {
        const start = new Date(b.startTime).getTime();
        const end = new Date(b.endTime).getTime();
        return acc + Math.round((end - start) / 60000);
      }, 0);
  }, [filteredBookings]);

  const avgDuration = statsData?.averageDuration ?? clientAvgDuration;
  const totalMinutesBooked = statsData?.totalMinutesBooked ?? clientTotalMinutesBooked;

  const previousAvgDuration = useMemo(() => {
    if (previousPeriodBookings.length === 0) return 0;
    const totalMin = previousPeriodBookings.reduce((acc, b) => {
      const start = new Date(b.startTime).getTime();
      const end = new Date(b.endTime).getTime();
      return acc + (end - start) / 60000;
    }, 0);
    return Math.round(totalMin / previousPeriodBookings.length);
  }, [previousPeriodBookings]);

  const avgDurationChange =
    previousAvgDuration > 0
      ? ((avgDuration - previousAvgDuration) / previousAvgDuration) * 100
      : avgDuration > 0
        ? 100
        : 0;

  const popularEventType = useMemo(() => {
    // Prefer API data
    if (statsData?.topEventType) {
      return {
        id: statsData.topEventType.id,
        title: statsData.topEventType.title,
        count: statsData.topEventType.count,
        duration: eventTypes.find((et) => et.id === statsData.topEventType!.id)?.duration ?? 0,
      };
    }
    if (filteredBookings.length === 0) return null;
    const countMap: Record<string, number> = {};
    filteredBookings.forEach((b) => {
      countMap[b.eventTypeId] = (countMap[b.eventTypeId] || 0) + 1;
    });
    const topId = Object.entries(countMap).sort((a, b) => b[1] - a[1])[0]?.[0];
    const et = eventTypes.find((e) => e.id === topId) ?? null;
    if (!et) return null;
    return { id: et.id, title: et.title, count: countMap[et.id] ?? 0, duration: et.duration };
  }, [statsData, filteredBookings, eventTypes]);

  // ── Charts data ────────────────────────────────────────────────────────────

  // Bookings over time (area chart) — always computed client-side for granularity
  const bookingsOverTime = useMemo(() => {
    const days = parseInt(dateRange);
    const map: Record<string, number> = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = getDaysAgo(i);
      map[formatDate(d)] = 0;
    }
    filteredBookings.forEach((b) => {
      const key = formatDate(new Date(b.createdAt));
      if (key in map) map[key]++;
    });

    // If range > 14, aggregate by week
    if (days > 14) {
      const weekMap: Record<string, number> = {};
      const entries = Object.entries(map);
      entries.forEach(([date, count], idx) => {
        const weekNum = Math.floor(idx / 7);
        const weekStart = entries[weekNum * 7]?.[0] ?? date;
        weekMap[weekStart] = (weekMap[weekStart] ?? 0) + count;
      });
      return Object.entries(weekMap).map(([date, count]) => ({
        date,
        bookings: count,
      }));
    }

    return Object.entries(map).map(([date, count]) => ({
      date,
      bookings: count,
    }));
  }, [filteredBookings, dateRange]);

  // Bookings by event type (pie chart)
  const bookingsByEventType = useMemo(() => {
    const countMap: Record<string, number> = {};
    filteredBookings.forEach((b) => {
      const et = eventTypes.find((e) => e.id === b.eventTypeId);
      const name = et?.title ?? 'Unknown';
      countMap[name] = (countMap[name] || 0) + 1;
    });
    return Object.entries(countMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredBookings, eventTypes]);

  // Booking status breakdown (bar chart)
  const statusBreakdown = useMemo(() => {
    const confirmed = statsData?.confirmedBookings ?? filteredBookings.filter((b) => b.status === 'confirmed').length;
    const cancelled = statsData?.cancelledBookings ?? filteredBookings.filter((b) => b.status === 'cancelled').length;
    const pending = statsData?.pendingBookings ?? filteredBookings.filter((b) => b.status === 'pending').length;
    return [
      { name: 'Confirmed', count: confirmed, fill: STATUS_COLORS.confirmed },
      { name: 'Pending', count: pending, fill: STATUS_COLORS.pending },
      { name: 'Cancelled', count: cancelled, fill: STATUS_COLORS.cancelled },
    ];
  }, [statsData, filteredBookings]);

  // Popular time slots (bar chart) — prefer API data
  const popularTimeSlots = useMemo(() => {
    if (statsData?.bookingsByHour) {
      // Only show hours 6-22 for readability
      const hourMap = statsData.bookingsByHour;
      const result: { hour: string; bookings: number }[] = [];
      for (let i = 6; i <= 22; i++) {
        result.push({
          hour: `${String(i).padStart(2, '0')}:00`,
          bookings: hourMap[String(i)] ?? 0,
        });
      }
      return result;
    }
    // Client-side fallback
    const hourMap: Record<number, number> = {};
    for (let i = 6; i <= 22; i++) hourMap[i] = 0;
    filteredBookings.forEach((b) => {
      const hour = new Date(b.startTime).getHours();
      if (hour >= 6 && hour <= 22) hourMap[hour]++;
    });
    return Object.entries(hourMap).map(([hour, count]) => ({
      hour: `${hour.padStart(2, '0')}:00`,
      bookings: count,
    }));
  }, [statsData, filteredBookings]);

  // Bookings by day of week — from stats API
  const bookingsByDayOfWeek = useMemo(() => {
    if (!statsData?.bookingsByDay) return null;
    const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return dayOrder
      .map((day) => ({ day, bookings: statsData.bookingsByDay[day] ?? 0 }))
      .filter((d) => d.bookings > 0);
  }, [statsData]);

  // Weekly comparison (bar chart) — always computed client-side
  const weeklyComparison = useMemo(() => {
    const thisWeekStart = new Date();
    thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
    thisWeekStart.setHours(0, 0, 0, 0);

    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return days.map((day, i) => {
      const thisDayStart = new Date(thisWeekStart);
      thisDayStart.setDate(thisWeekStart.getDate() + i);
      const thisDayEnd = new Date(thisDayStart);
      thisDayEnd.setDate(thisDayEnd.getDate() + 1);

      const lastDayStart = new Date(lastWeekStart);
      lastDayStart.setDate(lastWeekStart.getDate() + i);
      const lastDayEnd = new Date(lastDayStart);
      lastDayEnd.setDate(lastDayEnd.getDate() + 1);

      const thisWeekCount = filteredBookings.filter((b) => {
        const d = new Date(b.startTime);
        return d >= thisDayStart && d < thisDayEnd;
      }).length;

      const lastWeekCount = filteredBookings.filter((b) => {
        const d = new Date(b.startTime);
        return d >= lastDayStart && d < lastDayEnd;
      }).length;

      return { day, thisWeek: thisWeekCount, lastWeek: lastWeekCount };
    });
  }, [filteredBookings]);

  // ── Format x-axis for area chart ─────────────────────────────────────────
  const formatXAxis = useCallback(
    (tickItem: string) => {
      const d = new Date(tickItem + 'T00:00:00');
      if (isNaN(d.getTime())) return tickItem;
      if (parseInt(dateRange) <= 14) {
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    },
    [dateRange]
  );

  // ── Render ──────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-36 rounded skeleton-shimmer" />
            <div className="h-4 w-56 rounded skeleton-shimmer mt-2" />
          </div>
          <div className="h-10 w-[160px] rounded-lg skeleton-shimmer" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-3">
                    <div className="h-4 w-24 rounded skeleton-shimmer" />
                    <div className="h-8 w-16 rounded skeleton-shimmer" />
                    <div className="h-3 w-20 rounded skeleton-shimmer" />
                  </div>
                  <div className="size-11 rounded-xl skeleton-shimmer" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="h-64 rounded skeleton-shimmer" />
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="h-64 rounded skeleton-shimmer" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your booking performance and insights
          </p>
        </div>
        <div className="flex items-center gap-3">
          {statsError && (
            <Badge variant="outline" className="text-amber-600 border-amber-300 dark:text-amber-400 dark:border-amber-700 text-xs">
              Using cached data
            </Badge>
          )}
          <Select
            value={dateRange}
            onValueChange={(v) => setDateRange(v as DateRange)}
          >
            <SelectTrigger className="w-[160px]">
              <Calendar className="mr-2 size-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Stat Cards — 5 cards now */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Bookings"
          value={totalBookings}
          change={bookingsChange}
          icon={Users}
          gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
          delay={0}
        />
        <StatCard
          title="Confirmation Rate"
          value={confirmationRate}
          change={confirmRateChange}
          icon={CheckCircle2}
          gradient="bg-gradient-to-br from-teal-500 to-teal-600"
          delay={0.05}
          suffix="%"
        />
        <StatCard
          title="Avg. Duration"
          value={avgDuration}
          change={avgDurationChange}
          icon={Clock}
          gradient="bg-gradient-to-br from-violet-500 to-violet-600"
          delay={0.1}
          suffix=" min"
        />
        <StatCard
          title="Total Booked"
          value={totalMinutesBooked}
          icon={Timer}
          gradient="bg-gradient-to-br from-rose-500 to-rose-600"
          delay={0.12}
          suffix=" min"
        />
        {/* Popular Event Type - Text Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500 to-amber-600 opacity-[0.07]" />
            <CardContent className="relative p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Top Event Type</p>
                  <p className="text-xl font-bold tracking-tight truncate max-w-[140px]">
                    {popularEventType?.title ?? 'N/A'}
                  </p>
                  {popularEventType && (
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant="secondary"
                        className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/15"
                      >
                        {popularEventType.duration} min
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {popularEventType.count} bookings
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 shadow-sm">
                  <Zap className="size-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts Row 1: Area Chart + Pie Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Bookings Over Time */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="lg:col-span-2"
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Bookings Over Time
                  </CardTitle>
                  <CardDescription>
                    Booking trends for the last {dateRange} days
                  </CardDescription>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15"
                >
                  <Activity className="mr-1 size-3" />
                  Live
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {bookingsOverTime.length === 0 ||
              bookingsOverTime.every((d) => d.bookings === 0) ? (
                <EmptyChartState message="No booking data for this period" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={bookingsOverTime}>
                    <defs>
                      <linearGradient id="bookingGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatXAxis}
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      axisLine={{ className: 'stroke-border' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="bookings"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      fill="url(#bookingGradient)"
                      animationDuration={1200}
                      name="Bookings"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Bookings by Event Type - Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <Card className="h-full border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">
                By Event Type
              </CardTitle>
              <CardDescription>Distribution across event types</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {bookingsByEventType.length === 0 ? (
                <EmptyChartState message="No event type data" />
              ) : (
                <div className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={bookingsByEventType}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                        animationDuration={1000}
                        stroke="none"
                      >
                        {bookingsByEventType.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 flex flex-wrap justify-center gap-3">
                    {bookingsByEventType.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-1.5">
                        <div
                          className="size-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              CHART_COLORS[index % CHART_COLORS.length],
                          }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {entry.name} ({entry.value})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts Row 2: Status Breakdown + Popular Time Slots */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Booking Status Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">
                Booking Status
              </CardTitle>
              <CardDescription>
                Confirmed, pending, and cancelled bookings
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {filteredBookings.length === 0 ? (
                <EmptyChartState message="No booking data for this period" />
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={statusBreakdown} barSize={48}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      axisLine={{ className: 'stroke-border' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 0, 0]}
                      animationDuration={1000}
                      name="Bookings"
                    >
                      {statusBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Popular Time Slots */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">
                Popular Time Slots
              </CardTitle>
              <CardDescription>
                Bookings by hour of the day
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {filteredBookings.length === 0 ? (
                <EmptyChartState message="No booking data for this period" />
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={popularTimeSlots} barSize={16}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis
                      dataKey="hour"
                      tick={{ fontSize: 10 }}
                      className="text-muted-foreground"
                      axisLine={{ className: 'stroke-border' }}
                      tickLine={false}
                      interval={2}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="bookings"
                      fill="#14B8A6"
                      radius={[4, 4, 0, 0]}
                      animationDuration={1000}
                      name="Bookings"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Charts Row 3: Weekly Comparison + Bookings by Day of Week */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly Comparison */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Weekly Comparison
                  </CardTitle>
                  <CardDescription>
                    This week vs last week by day
                  </CardDescription>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="size-2.5 rounded-full bg-emerald-500" />
                    <span className="text-muted-foreground">This Week</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="size-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span className="text-muted-foreground">Last Week</span>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {filteredBookings.length === 0 ? (
                <EmptyChartState message="No booking data for this period" />
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={weeklyComparison} barSize={28} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      axisLine={{ className: 'stroke-border' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="lastWeek"
                      fill="oklch(0.7 0 0)"
                      radius={[4, 4, 0, 0]}
                      animationDuration={1000}
                      name="Last Week"
                    />
                    <Bar
                      dataKey="thisWeek"
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                      animationDuration={1000}
                      name="This Week"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Bookings by Day of Week (from stats API) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
        >
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 card-glow">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">
                Busiest Days
              </CardTitle>
              <CardDescription>
                Bookings by day of the week
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {!bookingsByDayOfWeek || bookingsByDayOfWeek.length === 0 ? (
                <EmptyChartState message="No booking data for this period" />
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={bookingsByDayOfWeek} barSize={40}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      axisLine={{ className: 'stroke-border' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="bookings"
                      fill="#10B981"
                      radius={[6, 6, 0, 0]}
                      animationDuration={1000}
                      name="Bookings"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
