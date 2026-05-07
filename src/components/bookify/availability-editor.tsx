'use client';

import { useState, useEffect, useCallback } from 'react';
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

function formatTimeDisplay(time24: string): string {
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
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

  // ── Check if changed ───────────────────────────────────────────────────────

  const hasChanges = JSON.stringify(schedule) !== JSON.stringify(originalSchedule);

  // ── Loading skeleton ───────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded-lg bg-muted" />
        </div>
        {[...Array(7)].map((_, i) => (
          <Card key={i} className="animate-pulse">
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
      {/* Header */}
      <div className="space-y-1">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold tracking-tight"
        >
          Availability
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="text-muted-foreground"
        >
          Define when you&apos;re available for bookings. Set your weekly schedule below.
        </motion.p>
      </div>

      {/* Timezone badge */}
      <motion.div
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-2"
      >
        <Globe className="size-4 text-emerald-600 dark:text-emerald-400" />
        <span className="text-sm text-muted-foreground">Timezone:</span>
        <Badge variant="secondary" className="font-mono text-xs">
          {userTimezone}
        </Badge>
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
                        className="data-[state=checked]:bg-emerald-500 transition-all duration-200"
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

                        {/* Add hours */}
                        {day.slots.length < 3 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-700"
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

      {/* Action buttons */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex flex-wrap items-center gap-3"
      >
        <Button
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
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
          className="gap-2 transition-all duration-200 hover:border-emerald-200 dark:hover:border-emerald-800"
        >
          <RotateCcw className="size-4" />
          Reset
        </Button>

        <Button
          variant="ghost"
          onClick={handleResetDefaults}
          disabled={saving}
          className="gap-2 text-muted-foreground"
        >
          <Clock className="size-4" />
          Reset to Defaults
        </Button>
      </motion.div>
    </div>
  );
}
