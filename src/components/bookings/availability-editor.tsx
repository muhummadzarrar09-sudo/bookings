'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Plus,
  Trash2,
  RotateCcw,
  Save,
  Globe,
  Loader2,
  AlertCircle,
  Copy,
  BarChart3,
  TrendingUp,
  Sunrise,
  Sun,
  Sunset,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getAvailability, updateAvailability } from '@/lib/api';
import type { Availability } from '@/lib/types';

// ── Constants ──────────────────────────────────────────────────────────────────

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DaySchedule {
  dayOfWeek: number;
  enabled: boolean;
  slots: { startTime: string; endTime: string }[];
}

const DEFAULT_SCHEDULE: DaySchedule[] = [
  { dayOfWeek: 0, enabled: false, slots: [] },
  { dayOfWeek: 1, enabled: true, slots: [{ startTime: '09:00', endTime: '17:00' }] },
  { dayOfWeek: 2, enabled: true, slots: [{ startTime: '09:00', endTime: '17:00' }] },
  { dayOfWeek: 3, enabled: true, slots: [{ startTime: '09:00', endTime: '17:00' }] },
  { dayOfWeek: 4, enabled: true, slots: [{ startTime: '09:00', endTime: '17:00' }] },
  { dayOfWeek: 5, enabled: true, slots: [{ startTime: '09:00', endTime: '17:00' }] },
  { dayOfWeek: 6, enabled: false, slots: [] },
];

// Generate 15-min interval time options: 00:00, 00:15, 00:30, ... 23:45
const TIME_OPTIONS: string[] = [];
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 15) {
    TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
}

// Time period markers for visual reference
const TIME_MARKERS = [
  { time: '06:00', label: '6 AM', icon: Sunrise },
  { time: '09:00', label: '9 AM', icon: Sun },
  { time: '12:00', label: '12 PM', icon: Sun },
  { time: '17:00', label: '5 PM', icon: Sunset },
  { time: '21:00', label: '9 PM', icon: MoonIcon },
];

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function formatTimeDisplay(time24: string): string {
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/** Calculate total weekly hours from a schedule */
function calcWeeklyHours(schedule: DaySchedule[]): number {
  let totalMinutes = 0;
  schedule.forEach((day) => {
    if (!day.enabled) return;
    day.slots.forEach((slot) => {
      const [sh, sm] = slot.startTime.split(':').map(Number);
      const [eh, em] = slot.endTime.split(':').map(Number);
      const startMin = sh * 60 + sm;
      const endMin = eh * 60 + em;
      if (endMin > startMin) totalMinutes += endMin - startMin;
    });
  });
  return totalMinutes / 60;
}

// ── Props ──────────────────────────────────────────────────────────────────────

interface AvailabilityEditorProps {
  userId: string;
}

// ── Component ──────────────────────────────────────────────────────────────────

export function AvailabilityEditor({ userId }: AvailabilityEditorProps) {
  const [schedule, setSchedule] = useState<DaySchedule[]>(DEFAULT_SCHEDULE);
  const [originalSchedule, setOriginalSchedule] = useState<DaySchedule[]>(DEFAULT_SCHEDULE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // ── Computed weekly stats ───────────────────────────────────────────────────

  const weeklyHours = useMemo(() => calcWeeklyHours(schedule), [schedule]);
  const activeDays = useMemo(() => schedule.filter((d) => d.enabled).length, [schedule]);
  const avgHoursPerDay = activeDays > 0 ? weeklyHours / activeDays : 0;

  // ── Load availability ──────────────────────────────────────────────────────

  const loadAvailability = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAvailability(userId);
      if (data && data.length > 0) {
        const newSchedule: DaySchedule[] = DAY_NAMES.map((_, i) => {
          const daySlots = data.filter((a: Availability) => a.dayOfWeek === i);
          if (daySlots.length === 0) {
            return { dayOfWeek: i, enabled: false, slots: [] };
          }
          return {
            dayOfWeek: i,
            enabled: daySlots[0].active ?? daySlots.length > 0,
            slots: daySlots.map((s: Availability) => ({
              startTime: s.startTime,
              endTime: s.endTime,
            })),
          };
        });
        setSchedule(newSchedule);
        setOriginalSchedule(newSchedule);
      }
    } catch {
      toast.error('Failed to load availability');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  // ── Validation ─────────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    schedule.forEach((day) => {
      if (!day.enabled) return;
      day.slots.forEach((slot, idx) => {
        const key = `${day.dayOfWeek}-${idx}`;
        if (slot.startTime >= slot.endTime) {
          newErrors[key] = 'End time must be after start time';
        }
      });
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!validate()) {
      toast.error('Please fix the time conflicts before saving');
      return;
    }
    try {
      setSaving(true);
      const payload: Partial<Availability>[] = [];
      schedule.forEach((day) => {
        if (day.enabled && day.slots.length > 0) {
          day.slots.forEach((slot) => {
            payload.push({
              dayOfWeek: day.dayOfWeek,
              startTime: slot.startTime,
              endTime: slot.endTime,
              active: true,
            });
          });
        } else {
          payload.push({
            dayOfWeek: day.dayOfWeek,
            startTime: '09:00',
            endTime: '17:00',
            active: false,
          });
        }
      });
      await updateAvailability(userId, payload);
      setOriginalSchedule(schedule);
      toast.success('Availability saved successfully');
    } catch {
      toast.error('Failed to save availability');
    } finally {
      setSaving(false);
    }
  };

  // ── Reset ──────────────────────────────────────────────────────────────────

  const handleReset = () => {
    setSchedule(originalSchedule);
    setErrors({});
    toast.info('Reset to last saved state');
  };

  const handleResetDefaults = () => {
    setSchedule(DEFAULT_SCHEDULE);
    setErrors({});
    toast.info('Reset to default schedule');
  };

  // ── Day toggle ─────────────────────────────────────────────────────────────

  const toggleDay = (dayOfWeek: number) => {
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        const enabled = !day.enabled;
        return {
          ...day,
          enabled,
          slots: enabled && day.slots.length === 0
            ? [{ startTime: '09:00', endTime: '17:00' }]
            : day.slots,
        };
      }),
    );
  };

  // ── Add time slot ──────────────────────────────────────────────────────────

  const addSlot = (dayOfWeek: number) => {
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        const lastEnd = day.slots.length > 0 ? day.slots[day.slots.length - 1].endTime : '09:00';
        const newStart = lastEnd;
        // Calculate a reasonable end time (1 hour later)
        const [h] = newStart.split(':').map(Number);
        const newEndH = Math.min(h + 1, 23);
        const newEnd = `${String(newEndH).padStart(2, '0')}:00`;
        return { ...day, slots: [...day.slots, { startTime: newStart, endTime: newEnd }] };
      }),
    );
  };

  // ── Remove time slot ───────────────────────────────────────────────────────

  const removeSlot = (dayOfWeek: number, slotIndex: number) => {
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        const newSlots = day.slots.filter((_, i) => i !== slotIndex);
        return { ...day, slots: newSlots };
      }),
    );
  };

  // ── Update time slot ───────────────────────────────────────────────────────

  const updateSlot = (dayOfWeek: number, slotIndex: number, field: 'startTime' | 'endTime', value: string) => {
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        const newSlots = day.slots.map((slot, i) =>
          i === slotIndex ? { ...slot, [field]: value } : slot,
        );
        return { ...day, slots: newSlots };
      }),
    );
    // Clear error for this slot
    const key = `${dayOfWeek}-${slotIndex}`;
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  // ── Copy Monday to All ─────────────────────────────────────────────────────

  const handleCopyMondayToAll = () => {
    const mondaySchedule = schedule.find((d) => d.dayOfWeek === 1);
    if (!mondaySchedule) return;
    setSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek === 1 || !day.enabled) return day;
        return {
          ...day,
          slots: mondaySchedule.slots.map((s) => ({ ...s })),
        };
      }),
    );
    toast.success('Copied Monday schedule to all active days');
  };

  // ── Check if changed ───────────────────────────────────────────────────────

  const hasChanges = JSON.stringify(schedule) !== JSON.stringify(originalSchedule);

  // ── Loading skeleton ───────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-48 skeleton-shimmer rounded-lg" />
          <div className="h-4 w-72 skeleton-shimmer rounded-lg" />
        </div>
        {[...Array(7)].map((_, i) => (
          <Card key={i} className="skeleton-shimmer">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="h-5 w-20 rounded bg-muted" />
                <div className="h-5 w-10 rounded bg-muted" />
                <div className="h-9 w-32 rounded bg-muted" />
                <div className="h-4 w-4 rounded bg-muted" />
                <div className="h-9 w-32 rounded bg-muted" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Sticky Action Bar */}
      <div className="sticky top-0 z-30 -mx-4 md:-mx-6 lg:-mx-8 px-4 md:px-6 lg:px-8 py-3 bg-background/80 backdrop-blur-md border-b border-border/50 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Availability</h1>
          <p className="text-xs text-muted-foreground">Define when you&apos;re available for bookings</p>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1"
            >
              <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
              Unsaved changes
            </motion.span>
          )}
          <Button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-95 btn-flash transition-all duration-200 h-9"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={saving || !hasChanges}
            className="h-9 gap-1.5 text-xs"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* ── Weekly Overview Stat Bar ──────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <Card className="overflow-hidden border-0 shadow-md bg-gradient-to-r from-emerald-50/80 to-teal-50/80 dark:from-emerald-950/30 dark:to-teal-950/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Weekly Overview</span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Clock className="size-3.5 text-emerald-500 dark:text-emerald-400" />
                  <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                    {weeklyHours.toFixed(1)}
                  </span>
                  <span className="text-xs text-emerald-600/70 dark:text-emerald-400/70">hrs</span>
                </div>
                <p className="text-[11px] text-emerald-600/70 dark:text-emerald-400/70">Total / week</p>
              </div>
              <div className="text-center border-x border-emerald-200/50 dark:border-emerald-800/30">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingUp className="size-3.5 text-teal-500 dark:text-teal-400" />
                  <span className="text-2xl font-bold text-teal-700 dark:text-teal-300">
                    {avgHoursPerDay.toFixed(1)}
                  </span>
                  <span className="text-xs text-teal-600/70 dark:text-teal-400/70">hrs</span>
                </div>
                <p className="text-[11px] text-teal-600/70 dark:text-teal-400/70">Avg / day</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Sun className="size-3.5 text-amber-500 dark:text-amber-400" />
                  <span className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                    {activeDays}
                  </span>
                  <span className="text-xs text-amber-600/70 dark:text-amber-400/70">days</span>
                </div>
                <p className="text-[11px] text-amber-600/70 dark:text-amber-400/70">Active days</p>
              </div>
            </div>
            {/* Mini bar visualization */}
            <div className="mt-3 flex gap-0.5 h-2 rounded-full overflow-hidden bg-emerald-100/50 dark:bg-emerald-900/30">
              {schedule.map((day) => {
                const dayHours = day.enabled
                  ? day.slots.reduce((acc, s) => {
                      const [sh, sm] = s.startTime.split(':').map(Number);
                      const [eh, em] = s.endTime.split(':').map(Number);
                      return acc + ((eh * 60 + em) - (sh * 60 + sm)) / 60;
                    }, 0)
                  : 0;
                const maxHours = 12;
                const pct = Math.min((dayHours / maxHours) * 100, 100);
                return (
                  <div
                    key={day.dayOfWeek}
                    className="flex-1 flex items-center"
                    title={`${DAY_SHORT[day.dayOfWeek]}: ${dayHours.toFixed(1)}h`}
                  >
                    <div
                      className={`w-full rounded-sm transition-all duration-500 ${
                        day.enabled
                          ? 'bg-gradient-to-r from-emerald-400 to-teal-400 dark:from-emerald-500 dark:to-teal-500'
                          : 'bg-emerald-200/30 dark:bg-emerald-800/20'
                      }`}
                      style={{ height: day.enabled ? `${Math.max(pct, 10)}%` : '10%' }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex gap-0.5">
              {DAY_SHORT.map((d) => (
                <div key={d} className="flex-1 text-center text-[9px] text-emerald-500/60 dark:text-emerald-400/50 font-medium">
                  {d}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick actions row: Timezone + Copy Monday */}
      <motion.div
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-wrap items-center gap-3"
      >
        <div className="flex items-center gap-2">
          <Globe className="size-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-sm text-muted-foreground">Timezone:</span>
          <Badge variant="secondary" className="font-mono text-xs">
            {userTimezone}
          </Badge>
        </div>
        <Separator orientation="vertical" className="h-4" />
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopyMondayToAll}
          className="h-7 gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200"
        >
          <Copy className="size-3" />
          Copy Monday to All
        </Button>
      </motion.div>

      {/* ── Time Markers / Visual Day Guide ────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.12 }}
      >
        <Card className="border-dashed border-emerald-200/50 dark:border-emerald-800/30 bg-emerald-50/30 dark:bg-emerald-950/10">
          <CardContent className="py-2.5 px-4">
            <div className="flex items-center gap-1 overflow-x-auto">
              <span className="text-[10px] font-medium text-muted-foreground mr-2 shrink-0">Day Timeline</span>
              {TIME_MARKERS.map((marker) => {
                const MarkerIcon = marker.icon;
                return (
                  <div key={marker.time} className="flex items-center gap-1 shrink-0">
                    <div className="size-px h-3 bg-emerald-300/50 dark:bg-emerald-700/50" />
                    <MarkerIcon className="size-3 text-muted-foreground/50" />
                    <span className="text-[10px] text-muted-foreground/60 font-mono">{marker.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Separator />

      {/* Weekly schedule */}
      <div className="space-y-3">
        {schedule.map((day, dayIndex) => (
          <motion.div
            key={day.dayOfWeek}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: dayIndex * 0.04 }}
          >
      <Card className={`transition-all duration-200 card-glow ${
                !day.enabled ? 'border-dashed opacity-50' : 'border-emerald-100 dark:border-emerald-900/50 hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800/50'
              }`}>
              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Day header row */}
                  <div className="flex items-center gap-4">
                    <div className="flex w-28 shrink-0 items-center gap-3">
                      <Switch
                        checked={day.enabled}
                        onCheckedChange={() => toggleDay(day.dayOfWeek)}
                        className="data-[state=checked]:bg-emerald-500 transition-all duration-300 data-[state=checked]:shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                      />
                      <span
                        className={`text-sm font-semibold ${
                          day.enabled ? 'text-foreground' : 'text-muted-foreground'
                        }`}
                      >
                        {DAY_SHORT[day.dayOfWeek]}
                      </span>
                    </div>

                    {/* Time slots */}
                    {day.enabled && (
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <AnimatePresence mode="popLayout">
                          {day.slots.map((slot, slotIdx) => {
                            const errorKey = `${day.dayOfWeek}-${slotIdx}`;
                            const hasError = !!errors[errorKey];
                            return (
                              <motion.div
                                key={slotIdx}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.15 }}
                                className="flex items-center gap-1.5"
                              >
                                {/* Start time */}
                                <Select
                                  value={slot.startTime}
                                  onValueChange={(val) =>
                                    updateSlot(day.dayOfWeek, slotIdx, 'startTime', val)
                                  }
                                >
                                  <SelectTrigger
                                    size="sm"
                                    className={`w-[110px] font-mono text-xs transition-colors duration-200 focus:ring-1 focus:ring-emerald-300 ${
                                      hasError ? 'border-red-400 ring-1 ring-red-200' : ''
                                    }`}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {TIME_OPTIONS.map((time) => (
                                      <SelectItem key={time} value={time} className="font-mono text-xs">
                                        {formatTimeDisplay(time)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>

                                <span className="text-xs text-muted-foreground">&ndash;</span>

                                {/* End time */}
                                <Select
                                  value={slot.endTime}
                                  onValueChange={(val) =>
                                    updateSlot(day.dayOfWeek, slotIdx, 'endTime', val)
                                  }
                                >
                                  <SelectTrigger
                                    size="sm"
                                    className={`w-[110px] font-mono text-xs transition-colors duration-200 focus:ring-1 focus:ring-emerald-300 ${
                                      hasError ? 'border-red-400 ring-1 ring-red-200' : ''
                                    }`}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {TIME_OPTIONS.map((time) => (
                                      <SelectItem key={time} value={time} className="font-mono text-xs">
                                        {formatTimeDisplay(time)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>

                                {/* Delete slot button */}
                                {day.slots.length > 1 && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 text-muted-foreground hover:text-red-500"
                                    onClick={() => removeSlot(day.dayOfWeek, slotIdx)}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                )}

                                {hasError && (
                                  <motion.span
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="flex items-center gap-1 text-xs text-red-500"
                                  >
                                    <AlertCircle className="size-3" />
                                    {errors[errorKey]}
                                  </motion.span>
                                )}
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>

                        {/* Add hours — prominent dashed border with emerald gradient hover */}
                        {day.slots.length < 3 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1 text-xs border-dashed border-2 border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 hover:text-white dark:hover:text-white hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-gradient-to-r hover:from-emerald-500 hover:to-teal-500 dark:hover:from-emerald-600 dark:hover:to-teal-600 transition-all duration-300 shadow-sm hover:shadow-md"
                            onClick={() => addSlot(day.dayOfWeek)}
                          >
                            <Plus className="size-3" />
                            Add hours
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Disabled day indicator */}
                    {!day.enabled && (
                      <span className="text-xs text-muted-foreground italic">Unavailable</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Separator />

      {/* Bottom action bar (secondary actions) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex flex-wrap items-center gap-3 pt-2"
      >
        <Button
          variant="ghost"
          onClick={handleResetDefaults}
          disabled={saving}
          className="gap-2 text-muted-foreground text-xs"
        >
          <Clock className="size-3.5" />
          Reset to Defaults
        </Button>

        {/* Timezone indicator */}
        <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <Globe className="size-3.5 text-emerald-500 dark:text-emerald-400" />
          <span className="font-mono">{userTimezone}</span>
        </div>
      </motion.div>
    </div>
  );
}
