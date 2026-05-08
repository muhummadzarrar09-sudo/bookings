'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarOff,
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Clock,
  Tag,
  ShieldOff,
  PartyPopper,
  Flag,
  Sun,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Zap,
  Umbrella,
  HeartPulse,
  CalendarClock,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import {
  getScheduleOverrides,
  createScheduleOverride,
  updateScheduleOverride,
  deleteScheduleOverride,
} from '@/lib/api';
import type { ScheduleOverride } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTimeShort(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

function isToday(dateStr: string): boolean {
  return dateStr === new Date().toISOString().slice(0, 10);
}

function isPast(dateStr: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return dateStr < today;
}

function isThisWeek(dateStr: string): boolean {
  const today = new Date();
  const d = new Date(dateStr + 'T00:00:00');
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  return d >= startOfWeek && d <= endOfWeek;
}

// Generate time options in 30-min increments
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? '00' : '30';
  return `${h.toString().padStart(2, '0')}:${m}`;
});

// Common holidays for quick-add
const COMMON_HOLIDAYS = [
  { label: "New Year's Day", month: 1, day: 1 },
  { label: "Valentine's Day", month: 2, day: 14 },
  { label: "Presidents' Day", month: 2, day: 17 },
  { label: "Memorial Day", month: 5, day: 26 },
  { label: "Independence Day", month: 7, day: 4 },
  { label: "Labor Day", month: 9, day: 1 },
  { label: "Thanksgiving", month: 11, day: 27 },
  { label: "Day After Thanksgiving", month: 11, day: 28 },
  { label: "Christmas Eve", month: 12, day: 24 },
  { label: "Christmas Day", month: 12, day: 25 },
  { label: "New Year's Eve", month: 12, day: 31 },
];

// ── Color-coded Override Categories ──────────────────────────────────────────

type OverrideCategory = 'vacation' | 'sick' | 'custom' | 'block';

/** Determine the semantic category of an override based on its reason */
function getOverrideCategory(reason: string | null, type: string): OverrideCategory {
  if (type === 'override') return 'custom';
  if (!reason) return 'block';
  const r = reason.toLowerCase();
  if (r.includes('vacation') || r.includes('pto') || r.includes('time off') || r.includes('holiday')) return 'vacation';
  if (r.includes('sick') || r.includes('medical') || r.includes('doctor') || r.includes('health')) return 'sick';
  if (r.includes('custom') || r.includes('hours') || r.includes('shift')) return 'custom';
  return 'block';
}

const CATEGORY_STYLES: Record<OverrideCategory, {
  gradient: string;
  badgeBg: string;
  badgeText: string;
  icon: React.ElementType;
  label: string;
  calendarBg: string;
  calendarText: string;
  dotColor: string;
}> = {
  vacation: {
    gradient: 'bg-gradient-to-r from-amber-400 to-amber-500',
    badgeBg: 'bg-amber-100 dark:bg-amber-900/30',
    badgeText: 'text-amber-700 dark:text-amber-300',
    icon: Umbrella,
    label: 'Vacation',
    calendarBg: 'bg-amber-100 dark:bg-amber-900/40',
    calendarText: 'text-amber-700 dark:text-amber-300',
    dotColor: 'bg-amber-500',
  },
  sick: {
    gradient: 'bg-gradient-to-r from-red-400 to-red-500',
    badgeBg: 'bg-red-100 dark:bg-red-900/30',
    badgeText: 'text-red-700 dark:text-red-300',
    icon: HeartPulse,
    label: 'Sick',
    calendarBg: 'bg-red-100 dark:bg-red-900/40',
    calendarText: 'text-red-700 dark:text-red-300',
    dotColor: 'bg-red-500',
  },
  custom: {
    gradient: 'bg-gradient-to-r from-teal-400 to-emerald-500',
    badgeBg: 'bg-teal-100 dark:bg-teal-900/30',
    badgeText: 'text-teal-700 dark:text-teal-300',
    icon: CalendarClock,
    label: 'Custom Hours',
    calendarBg: 'bg-teal-100 dark:bg-teal-900/40',
    calendarText: 'text-teal-700 dark:text-teal-300',
    dotColor: 'bg-teal-500',
  },
  block: {
    gradient: 'bg-gradient-to-r from-rose-400 to-rose-500',
    badgeBg: 'bg-rose-100 dark:bg-rose-900/30',
    badgeText: 'text-rose-700 dark:text-rose-300',
    icon: ShieldOff,
    label: 'Block',
    calendarBg: 'bg-rose-100 dark:bg-rose-900/40',
    calendarText: 'text-rose-700 dark:text-rose-300',
    dotColor: 'bg-rose-500',
  },
};

// ── Mini Calendar ────────────────────────────────────────────────────────────

function MiniCalendar({
  overrides,
  currentMonth,
  onPrevMonth,
  onNextMonth,
}: {
  overrides: ScheduleOverride[];
  currentMonth: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date().toISOString().slice(0, 10);

  const overrideDates = useMemo(() => {
    const map = new Map<string, OverrideCategory>();
    overrides.forEach((o) => {
      map.set(o.date, getOverrideCategory(o.reason, o.type));
    });
    return map;
  }, [overrides]);

  const days = useMemo(() => {
    const arr: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    return arr;
  }, [firstDay, daysInMonth]);

  const monthName = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <Card className="overflow-hidden border border-border/50 card-glow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={onPrevMonth}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-semibold">{monthName}</span>
          <button
            onClick={onNextMonth}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <div
              key={d}
              className="text-[10px] font-medium text-muted-foreground py-1"
            >
              {d}
            </div>
          ))}
          {days.map((day, i) => {
            if (day === null) return <div key={`empty-${i}`} />;
            const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
            const category = overrideDates.get(dateStr);
            const isTodayDate = dateStr === today;
            const style = category ? CATEGORY_STYLES[category] : null;
            return (
              <div
                key={dateStr}
                className={`
                  relative flex items-center justify-center size-8 rounded-md text-xs font-medium transition-all
                  ${category && style
                    ? `${style.calendarBg} ${style.calendarText}`
                    : isTodayDate
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : 'hover:bg-muted'
                  }
                `}
              >
                {day}
                {category && style && (
                  <div className={`absolute bottom-0.5 size-1 rounded-full ${style.dotColor}`} />
                )}
              </div>
            );
          })}
        </div>
        {/* Legend with color-coded categories */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-full bg-amber-500" />
            Vacation
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-full bg-red-500" />
            Sick
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-full bg-teal-500" />
            Custom
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-full bg-rose-500" />
            Block
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2 rounded-full bg-emerald-500" />
            Today
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Override Card (Color-coded) ──────────────────────────────────────────────

function OverrideCard({
  override,
  onEdit,
  onDelete,
}: {
  override: ScheduleOverride;
  onEdit: (o: ScheduleOverride) => void;
  onDelete: (o: ScheduleOverride) => void;
}) {
  const category = getOverrideCategory(override.reason, override.type);
  const style = CATEGORY_STYLES[category];
  const CategoryIcon = style.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="group overflow-hidden border border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 card-glow">
        <div className={`h-1 ${style.gradient}`} />
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              {/* Date */}
              <div className="flex items-center gap-2 mb-1.5">
                <CalendarDays className="size-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-semibold truncate">
                  {formatDateLong(override.date)}
                </span>
              </div>

              {/* Type Badge - color-coded by category */}
              <div className="flex items-center gap-2 mb-2">
                <Badge
                  className={`text-[10px] font-bold px-2 py-0.5 border-0 ${style.badgeBg} ${style.badgeText}`}
                >
                  <CategoryIcon className="size-3 mr-0.5" />
                  {style.label}
                </Badge>
              </div>

              {/* Custom Hours or All Day */}
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Clock className="size-3.5 shrink-0" />
                {override.type === 'override' && override.startTime && override.endTime
                  ? `${formatTimeShort(override.startTime)} - ${formatTimeShort(override.endTime)}`
                  : 'All day blocked'}
              </div>

              {/* Reason */}
              {override.reason && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Tag className="size-3.5 shrink-0" />
                  {override.reason}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onEdit(override)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
              >
                <Pencil className="size-3.5" />
              </button>
              <button
                onClick={() => onDelete(override)}
                className="p-1.5 rounded-md text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export function ScheduleOverrides() {
  const { userId } = useAppStore();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Calendar month state
  const [calMonth, setCalMonth] = useState(() => new Date());

  // Dialog state
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedOverride, setSelectedOverride] = useState<ScheduleOverride | null>(null);

  // Form state
  const [formDate, setFormDate] = useState('');
  const [formType, setFormType] = useState<'override' | 'block'>('block');
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('17:00');
  const [formReason, setFormReason] = useState('');

  // Holiday picker
  const [holidayPickerOpen, setHolidayPickerOpen] = useState(false);

  // Fetch overrides
  const {
    data: overrides = [],
    isLoading,
  } = useQuery({
    queryKey: ['schedule-overrides', userId],
    queryFn: () => getScheduleOverrides(userId!),
    enabled: !!userId,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: createScheduleOverride,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
      toast({ title: 'Override created', description: 'Schedule override has been added.' });
      resetForm();
      setAddDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to create override.', variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateScheduleOverride>[1] }) =>
      updateScheduleOverride(id, { ...data, userId: userId || undefined }), // SEC: ISSUE-5
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
      toast({ title: 'Override updated', description: 'Schedule override has been updated.' });
      resetForm();
      setEditDialogOpen(false);
      setSelectedOverride(null);
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to update override.', variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!userId) { throw new Error('Not authenticated') } // SEC: ISSUE-5
      return deleteScheduleOverride(id, userId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
      toast({ title: 'Override deleted', description: 'Schedule override has been removed.' });
      setDeleteDialogOpen(false);
      setSelectedOverride(null);
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to delete override.', variant: 'destructive' });
    },
  });

  // Split overrides into upcoming and past
  const { upcoming, past } = useMemo(() => {
    const up: ScheduleOverride[] = [];
    const pa: ScheduleOverride[] = [];
    overrides.forEach((o) => {
      if (isPast(o.date) && !isToday(o.date)) {
        pa.push(o);
      } else {
        up.push(o);
      }
    });
    return { upcoming: up, past: pa };
  }, [overrides]);

  const resetForm = useCallback(() => {
    setFormDate('');
    setFormType('block');
    setFormStartTime('09:00');
    setFormEndTime('17:00');
    setFormReason('');
  }, []);

  const handleAdd = () => {
    if (!userId || !formDate) return;
    createMutation.mutate({
      userId,
      date: formDate,
      type: formType,
      startTime: formType === 'override' ? formStartTime : undefined,
      endTime: formType === 'override' ? formEndTime : undefined,
      reason: formReason || undefined,
    });
  };

  const handleEdit = (override: ScheduleOverride) => {
    setSelectedOverride(override);
    setFormDate(override.date);
    setFormType(override.type as 'override' | 'block');
    setFormStartTime(override.startTime ?? '09:00');
    setFormEndTime(override.endTime ?? '17:00');
    setFormReason(override.reason ?? '');
    setEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (!selectedOverride) return;
    updateMutation.mutate({
      id: selectedOverride.id,
      data: {
        date: formDate,
        type: formType,
        startTime: formType === 'override' ? formStartTime : '',
        endTime: formType === 'override' ? formEndTime : '',
        reason: formReason || '',
      },
    });
  };

  const handleDelete = (override: ScheduleOverride) => {
    setSelectedOverride(override);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!selectedOverride) return;
    deleteMutation.mutate(selectedOverride.id);
  };

  const handleBlockThisWeek = () => {
    if (!userId) return;
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const promises: Promise<unknown>[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      if (!overrides.some((o) => o.date === dateStr)) {
        promises.push(
          createScheduleOverride({
            userId,
            date: dateStr,
            type: 'block',
            reason: 'Blocked week',
          }),
        );
      }
    }
    if (promises.length > 0) {
      Promise.all(promises).then(() => {
        queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
        toast({ title: 'Week blocked', description: 'This week has been blocked.' });
      });
    } else {
      toast({ title: 'Already blocked', description: 'All days this week already have overrides.' });
    }
  };

  const handleBlockToday = () => {
    if (!userId) return;
    const todayStr = new Date().toISOString().slice(0, 10);
    if (overrides.some((o) => o.date === todayStr)) {
      toast({ title: 'Already blocked', description: 'Today already has an override.' });
      return;
    }
    createScheduleOverride({
      userId,
      date: todayStr,
      type: 'block',
      reason: 'Blocked today',
    }).then(() => {
      queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
      toast({ title: 'Today blocked', description: 'Today has been blocked.' });
    });
  };

  const handleBlockNextMonday = () => {
    if (!userId) return;
    const today = new Date();
    const nextMonday = new Date(today);
    const daysUntilMonday = ((1 - today.getDay() + 7) % 7) || 7;
    nextMonday.setDate(today.getDate() + daysUntilMonday);
    const dateStr = nextMonday.toISOString().slice(0, 10);
    if (overrides.some((o) => o.date === dateStr)) {
      toast({ title: 'Already blocked', description: 'Next Monday already has an override.' });
      return;
    }
    createScheduleOverride({
      userId,
      date: dateStr,
      type: 'block',
      reason: 'Blocked Monday',
    }).then(() => {
      queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
      toast({ title: 'Monday blocked', description: 'Next Monday has been blocked.' });
    });
  };

  const handleAddHoliday = (holiday: (typeof COMMON_HOLIDAYS)[number]) => {
    if (!userId) return;
    const year = new Date().getFullYear();
    const dateStr = `${year}-${holiday.month.toString().padStart(2, '0')}-${holiday.day.toString().padStart(2, '0')}`;
    if (overrides.some((o) => o.date === dateStr)) {
      toast({ title: 'Already exists', description: `${holiday.label} already has an override.` });
      setHolidayPickerOpen(false);
      return;
    }
    createScheduleOverride({
      userId,
      date: dateStr,
      type: 'block',
      reason: holiday.label,
    }).then(() => {
      queryClient.invalidateQueries({ queryKey: ['schedule-overrides', userId] });
      toast({ title: 'Holiday added', description: `${holiday.label} has been blocked.` });
      setHolidayPickerOpen(false);
    });
  };

  const calPrevMonth = () => {
    setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };
  const calNextMonth = () => {
    setCalMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-400 to-teal-500 shadow-lg shadow-emerald-500/20">
              <CalendarOff className="size-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Date Overrides</h1>
          </div>
          <p className="text-sm text-muted-foreground ml-[52px]">
            Block dates or set custom hours for specific days
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick Block buttons */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleBlockToday}
            className="text-xs border-dashed border-2 hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all duration-200"
          >
            <Zap className="size-3.5 mr-1" />
            Block Today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleBlockThisWeek}
            className="text-xs hover:border-rose-300 dark:hover:border-rose-700 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all duration-200"
          >
            <ShieldOff className="size-3.5 mr-1" />
            Block This Week
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleBlockNextMonday}
            className="text-xs border-dashed hover:border-amber-300 dark:hover:border-amber-700 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-all duration-200"
          >
            <CalendarDays className="size-3.5 mr-1" />
            Block Next Mon
          </Button>
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHolidayPickerOpen(!holidayPickerOpen)}
              className="text-xs hover:border-amber-300 dark:hover:border-amber-700 hover:text-amber-600 dark:hover:text-amber-400"
            >
              <PartyPopper className="size-3.5 mr-1" />
              Add Holiday
            </Button>
            <AnimatePresence>
              {holidayPickerOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-1 z-50 w-56 rounded-lg border border-border bg-card shadow-xl"
                >
                  <div className="p-2">
                    <p className="text-xs font-semibold text-muted-foreground mb-1.5 px-1">
                      Common Holidays ({new Date().getFullYear()})
                    </p>
                    <ScrollArea className="max-h-64">
                      {COMMON_HOLIDAYS.map((h) => (
                        <button
                          key={h.label}
                          onClick={() => handleAddHoliday(h)}
                          className="flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-sm hover:bg-muted transition-colors text-left"
                        >
                          <Flag className="size-3 text-amber-500 shrink-0" />
                          <span className="truncate">{h.label}</span>
                          <span className="ml-auto text-[10px] text-muted-foreground shrink-0">
                            {h.month}/{h.day}
                          </span>
                        </button>
                      ))}
                    </ScrollArea>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <Button
            size="sm"
            onClick={() => {
              resetForm();
              setAddDialogOpen(true);
            }}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-md shadow-emerald-500/20"
          >
            <Plus className="size-3.5 mr-1" />
            Add Override
          </Button>
        </div>
      </motion.div>

      {/* ── Quick Block Section ────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="border-dashed border-2 border-muted-foreground/20 dark:border-muted-foreground/10 bg-muted/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="size-4 text-amber-500" />
              <h3 className="text-sm font-semibold">Quick Block</h3>
              <span className="text-xs text-muted-foreground">— Fast blocking shortcuts</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBlockToday}
                className="text-xs h-8 border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:border-rose-300 dark:hover:border-rose-700 transition-all duration-200"
              >
                <Zap className="size-3 mr-1" />
                Block Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBlockThisWeek}
                className="text-xs h-8 border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all duration-200"
              >
                <ShieldOff className="size-3 mr-1" />
                Block This Week
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBlockNextMonday}
                className="text-xs h-8 border-amber-200 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-all duration-200"
              >
                <CalendarDays className="size-3 mr-1" />
                Block Next Monday
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFormType('block');
                  setFormReason('Vacation');
                  setAddDialogOpen(true);
                }}
                className="text-xs h-8 border-amber-200 dark:border-amber-800/50 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-all duration-200"
              >
                <Umbrella className="size-3 mr-1" />
                Vacation Day
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFormType('block');
                  setFormReason('Sick day');
                  setAddDialogOpen(true);
                }}
                className="text-xs h-8 border-red-200 dark:border-red-800/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-all duration-200"
              >
                <HeartPulse className="size-3 mr-1" />
                Sick Day
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Override Lists */}
        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-xl skeleton-shimmer"
                />
              ))}
            </div>
          ) : (
            <Tabs defaultValue="upcoming" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="upcoming" className="gap-1.5">
                  <Sun className="size-3.5" />
                  Upcoming
                  {upcoming.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 text-[10px] px-1.5 py-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-0"
                    >
                      {upcoming.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="past" className="gap-1.5">
                  <CalendarDays className="size-3.5" />
                  Past
                  {past.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 text-[10px] px-1.5 py-0 bg-muted text-muted-foreground border-0"
                    >
                      {past.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="upcoming">
                {upcoming.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center py-16 text-center"
                  >
                    <div className="flex size-16 items-center justify-center rounded-2xl bg-muted/50 mb-4">
                      <CalendarOff className="size-8 text-muted-foreground/50 animate-float" />
                    </div>
                    <h3 className="text-lg font-semibold mb-1">No upcoming overrides</h3>
                    <p className="text-sm text-muted-foreground max-w-xs">
                      Block dates or set custom hours for specific days when your regular availability doesn&apos;t apply.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                      onClick={() => {
                        resetForm();
                        setAddDialogOpen(true);
                      }}
                    >
                      <Plus className="size-3.5 mr-1" />
                      Add Override
                    </Button>
                  </motion.div>
                ) : (
                  <div className="space-y-3">
                    <AnimatePresence mode="popLayout">
                      {upcoming.map((o) => (
                        <OverrideCard
                          key={o.id}
                          override={o}
                          onEdit={handleEdit}
                          onDelete={handleDelete}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="past">
                {past.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center py-16 text-center"
                  >
                    <div className="flex size-16 items-center justify-center rounded-2xl bg-muted/50 mb-4">
                      <CalendarDays className="size-8 text-muted-foreground/50" />
                    </div>
                    <h3 className="text-lg font-semibold mb-1">No past overrides</h3>
                    <p className="text-sm text-muted-foreground">
                      Past date overrides will appear here.
                    </p>
                  </motion.div>
                ) : (
                  <ScrollArea className="max-h-96">
                    <div className="space-y-3">
                      <AnimatePresence mode="popLayout">
                        {past.map((o) => (
                          <OverrideCard
                            key={o.id}
                            override={o}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </ScrollArea>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>

        {/* Right: Mini Calendar + Stats */}
        <div className="space-y-4">
          <MiniCalendar
            overrides={overrides}
            currentMonth={calMonth}
            onPrevMonth={calPrevMonth}
            onNextMonth={calNextMonth}
          />

          {/* Quick Stats */}
          <Card className="border border-border/50 card-glow">
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-3">Quick Stats</h3>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Upcoming</span>
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-0 text-xs">
                    {upcoming.length}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Umbrella className="size-3 text-amber-500" /> Vacation
                  </span>
                  <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-0 text-xs">
                    {overrides.filter((o) => getOverrideCategory(o.reason, o.type) === 'vacation' && !isPast(o.date)).length}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <HeartPulse className="size-3 text-red-500" /> Sick
                  </span>
                  <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-0 text-xs">
                    {overrides.filter((o) => getOverrideCategory(o.reason, o.type) === 'sick' && !isPast(o.date)).length}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <CalendarClock className="size-3 text-teal-500" /> Custom hours
                  </span>
                  <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300 border-0 text-xs">
                    {overrides.filter((o) => getOverrideCategory(o.reason, o.type) === 'custom' && !isPast(o.date)).length}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <ShieldOff className="size-3 text-rose-500" /> Blocked
                  </span>
                  <Badge className="bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300 border-0 text-xs">
                    {overrides.filter((o) => getOverrideCategory(o.reason, o.type) === 'block' && !isPast(o.date)).length}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Add Override Dialog ──────────────────────────────────────────── */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-rose-400 to-teal-500">
                <CalendarOff className="size-4 text-white" />
              </div>
              Add Date Override
            </DialogTitle>
            <DialogDescription>
              Block a date or set custom availability hours.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                min={new Date().toISOString().slice(0, 10)}
                className={`transition-all duration-200 ${
                  formDate && overrides.some((o) => o.date === formDate)
                    ? 'border-amber-400 dark:border-amber-600 ring-1 ring-amber-200 dark:ring-amber-800'
                    : ''
                }`}
              />
              {formDate && overrides.some((o) => o.date === formDate) && (
                <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Flag className="size-3" />
                  This date already has an override. It will be replaced.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={formType}
                onValueChange={(v) => setFormType(v as 'override' | 'block')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="block">
                    <div className="flex items-center gap-2">
                      <ShieldOff className="size-3.5 text-rose-500" />
                      Block Entire Day
                    </div>
                  </SelectItem>
                  <SelectItem value="override">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="size-3.5 text-teal-500" />
                      Custom Hours
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <AnimatePresence>
              {formType === 'override' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-2 gap-3 overflow-hidden"
                >
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Select value={formStartTime} onValueChange={setFormStartTime}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <ScrollArea className="max-h-48">
                          {TIME_OPTIONS.map((t) => (
                            <SelectItem key={t} value={t}>
                              {formatTimeShort(t)}
                            </SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Select value={formEndTime} onValueChange={setFormEndTime}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <ScrollArea className="max-h-48">
                          {TIME_OPTIONS.map((t) => (
                            <SelectItem key={t} value={t}>
                              {formatTimeShort(t)}
                            </SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Input
                placeholder="e.g., Vacation, Holiday, Sick day..."
                value={formReason}
                onChange={(e) => setFormReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={!formDate || isSubmitting}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin mr-1" />
              ) : (
                <Plus className="size-4 mr-1" />
              )}
              Add Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Override Dialog ─────────────────────────────────────────── */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="size-5 text-emerald-500" />
              Edit Date Override
            </DialogTitle>
            <DialogDescription>
              Update this schedule override.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={formType}
                onValueChange={(v) => setFormType(v as 'override' | 'block')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="block">
                    <div className="flex items-center gap-2">
                      <ShieldOff className="size-3.5 text-rose-500" />
                      Block Entire Day
                    </div>
                  </SelectItem>
                  <SelectItem value="override">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="size-3.5 text-teal-500" />
                      Custom Hours
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <AnimatePresence>
              {formType === 'override' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-2 gap-3 overflow-hidden"
                >
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Select value={formStartTime} onValueChange={setFormStartTime}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <ScrollArea className="max-h-48">
                          {TIME_OPTIONS.map((t) => (
                            <SelectItem key={t} value={t}>
                              {formatTimeShort(t)}
                            </SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Select value={formEndTime} onValueChange={setFormEndTime}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <ScrollArea className="max-h-48">
                          {TIME_OPTIONS.map((t) => (
                            <SelectItem key={t} value={t}>
                              {formatTimeShort(t)}
                            </SelectItem>
                          ))}
                        </ScrollArea>
                      </SelectContent>
                    </Select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Input
                placeholder="e.g., Vacation, Holiday, Sick day..."
                value={formReason}
                onChange={(e) => setFormReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditSubmit}
              disabled={isSubmitting}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin mr-1" />
              ) : (
                <Pencil className="size-4 mr-1" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ──────────────────────────────────────────── */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Override</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the override for{' '}
              <span className="font-semibold">
                {selectedOverride ? formatDateLong(selectedOverride.date) : ''}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete Override
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
