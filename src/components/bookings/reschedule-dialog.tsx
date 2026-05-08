'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Sun,
  Sunset,
  Moon,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isBefore,
  startOfDay,
  parseISO,
} from 'date-fns';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { rescheduleBooking, getEventType, getAvailableSlots } from '@/lib/api';
import type { Booking, EventType, TimeSlot } from '@/lib/types';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/store';

// ── Helpers ─────────────────────────────────────────────────────────────────

function categorizeSlots(slots: TimeSlot[]) {
  const morning: TimeSlot[] = [];
  const afternoon: TimeSlot[] = [];
  const evening: TimeSlot[] = [];

  for (const slot of slots) {
    const hour = new Date(slot.startTime).getHours();
    if (hour < 12) morning.push(slot);
    else if (hour < 17) afternoon.push(slot);
    else evening.push(slot);
  }

  return { morning, afternoon, evening };
}

// ── Calendar Component ──────────────────────────────────────────────────────

function RescheduleCalendar({
  currentMonth,
  onMonthChange,
  selectedDate,
  onSelectDate,
  availableDates,
}: {
  currentMonth: Date;
  onMonthChange: (d: Date) => void;
  selectedDate: Date | null;
  onSelectDate: (d: Date) => void;
  availableDates: Set<string>;
}) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  return (
    <div className="w-full">
      {/* Month Header */}
      <div className="flex items-center justify-between mb-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(subMonths(currentMonth, 1))}
          className="size-7"
        >
          <ChevronLeft className="size-3.5" />
        </Button>
        <h3 className="text-sm font-semibold text-foreground">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(addMonths(currentMonth, 1))}
          className="size-7"
        >
          <ChevronRight className="size-3.5" />
        </Button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {weekDays.map((d) => (
          <div
            key={d}
            className="flex items-center justify-center h-7 text-xs font-medium text-muted-foreground"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dateKey = format(day, 'yyyy-MM-dd');
          const isCurrentMonth = isSameMonth(day, currentMonth);
          const isPast = isBefore(day, startOfDay(new Date()));
          const isAvailable = availableDates.has(dateKey) && !isPast;
          const isSelected = selectedDate && isSameDay(day, selectedDate);
          const isTodayDate = isToday(day);

          return (
            <button
              key={day.toISOString()}
              disabled={!isAvailable || !isCurrentMonth}
              onClick={() => isAvailable && isCurrentMonth && onSelectDate(day)}
              className={`
                relative flex items-center justify-center h-8 w-full text-xs rounded-md transition-all
                ${!isCurrentMonth ? 'text-muted-foreground/30' : ''}
                ${isCurrentMonth && isPast ? 'text-muted-foreground/40 line-through' : ''}
                ${isCurrentMonth && !isPast && !isAvailable ? 'text-muted-foreground/40' : ''}
                ${isAvailable && isCurrentMonth ? 'text-foreground font-medium hover:bg-emerald-50 cursor-pointer' : ''}
                ${isSelected ? 'bg-emerald-500 text-white font-semibold hover:bg-emerald-600 shadow-sm' : ''}
                ${isTodayDate && !isSelected ? 'ring-1 ring-emerald-400' : ''}
                disabled:cursor-default
              `}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Slot Group Component ─────────────────────────────────────────────────────

function SlotGroup({
  label,
  icon: Icon,
  groupSlots,
  selectedSlot,
  onSelectSlot,
}: {
  label: string;
  icon: React.ElementType;
  groupSlots: TimeSlot[];
  selectedSlot: TimeSlot | null;
  onSelectSlot: (slot: TimeSlot) => void;
}) {
  if (groupSlots.length === 0) return null;
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="size-3 text-muted-foreground" />
        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {groupSlots.map((slot) => {
          const isSelected = selectedSlot?.startTime === slot.startTime;
          return (
            <Button
              key={slot.startTime}
              variant={isSelected ? 'default' : 'outline'}
              size="sm"
              onClick={() => onSelectSlot(slot)}
              className={`justify-center text-xs font-medium transition-all h-8 ${
                isSelected
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-500'
                  : 'hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700'
              }`}
            >
              {format(parseISO(slot.startTime), 'h:mm a')}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

// ── Time Slots Component ────────────────────────────────────────────────────

function TimeSlotsList({
  slots,
  selectedSlot,
  onSelectSlot,
  isLoading,
}: {
  slots: TimeSlot[];
  selectedSlot: TimeSlot | null;
  onSelectSlot: (slot: TimeSlot) => void;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-2 py-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full rounded-md" />
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <Clock className="size-8 text-muted-foreground/40 mb-2" />
        <p className="text-xs text-muted-foreground">No available times</p>
        <p className="text-[11px] text-muted-foreground/70 mt-0.5">Try a different date</p>
      </div>
    );
  }

  const { morning, afternoon, evening } = categorizeSlots(slots);

  return (
    <ScrollArea className="max-h-56">
      <div className="py-1 pr-2">
        <SlotGroup label="Morning" icon={Sun} groupSlots={morning} selectedSlot={selectedSlot} onSelectSlot={onSelectSlot} />
        <SlotGroup label="Afternoon" icon={Sunset} groupSlots={afternoon} selectedSlot={selectedSlot} onSelectSlot={onSelectSlot} />
        <SlotGroup label="Evening" icon={Moon} groupSlots={evening} selectedSlot={selectedSlot} onSelectSlot={onSelectSlot} />
      </div>
    </ScrollArea>
  );
}

// ── Main Reschedule Dialog ──────────────────────────────────────────────────

interface RescheduleDialogProps {
  booking: Booking;
  eventType: EventType | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRescheduled: (updatedBooking: Booking) => void;
}

export function RescheduleDialog({
  booking,
  eventType,
  open,
  onOpenChange,
  onRescheduled,
}: RescheduleDialogProps) {
  const { userId } = useAppStore();

  // UI state
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set());
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const eventColor = eventType?.color || '#10B981';
  const eventTypeId = booking.eventTypeId;
  const hostId = booking.hostId || userId;

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedDate(null);
      setSelectedSlot(null);
      setSlots([]);
      setCurrentMonth(new Date());
    }
  }, [open]);

  // Fetch available dates for the current month
  useEffect(() => {
    if (!eventTypeId || !hostId || !open) return;
    let cancelled = false;

    async function fetchDatesForMonth() {
      try {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(currentMonth);
        const dateSet = new Set<string>();

        const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
        const today = startOfDay(new Date());

        const fetchPromises = days
          .filter((d) => !isBefore(d, today))
          .map(async (day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            try {
              const daySlots = await getAvailableSlots(eventTypeId, dateStr, hostId);
              if (!cancelled && daySlots.some((s) => s.available)) {
                dateSet.add(dateStr);
              }
            } catch {
              // Skip errored dates
            }
          });

        await Promise.all(fetchPromises);
        if (!cancelled) setAvailableDates(dateSet);
      } catch {
        // Silently fail
      }
    }

    fetchDatesForMonth();
    return () => { cancelled = true; };
  }, [eventTypeId, hostId, currentMonth, open]);

  // Fetch slots for selected date
  const fetchSlotsForDate = useCallback(
    async (date: Date) => {
      if (!eventTypeId || !hostId) return;
      setLoadingSlots(true);
      try {
        const dateStr = format(date, 'yyyy-MM-dd');
        const result = await getAvailableSlots(eventTypeId, dateStr, hostId);
        setSlots(result.filter((s) => s.available));
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    },
    [eventTypeId, hostId]
  );

  useEffect(() => {
    if (selectedDate && open) {
      fetchSlotsForDate(selectedDate);
    } else {
      setSlots([]);
    }
  }, [selectedDate, fetchSlotsForDate, open]);

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
  };

  const handleSelectSlot = (slot: TimeSlot) => {
    setSelectedSlot(slot);
  };

  const handleReschedule = async () => {
    if (!selectedSlot) return;
    if (!userId) { // FIXED: V6-BUG-2 — Guard against null userId before reschedule
      toast.error('You must be logged in to reschedule a booking');
      return;
    }

    setRescheduling(true);
    try {
      const updated = await rescheduleBooking(booking.id, userId, { // FIXED: V5-BUG-1
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        timezone: booking.timezone,
      });
      toast.success('Booking rescheduled successfully!');
      onRescheduled(updated);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reschedule booking');
    } finally {
      setRescheduling(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[580px] p-0 overflow-hidden">
        {/* Header with gradient accent */}
        <div className="h-1.5" style={{ backgroundColor: eventColor }} />
        <div className="px-6 pt-4 pb-2">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="size-5 text-emerald-500" />
              Reschedule Booking
            </DialogTitle>
            <DialogDescription>
              Pick a new date and time for this booking.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Current booking info */}
        <div className="mx-6 mb-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="size-3.5 text-amber-600" />
            <span className="text-xs font-semibold text-amber-700">Current Time</span>
          </div>
          <p className="text-sm font-medium text-foreground">
            {format(parseISO(booking.startTime), 'EEEE, MMMM d, yyyy')}
          </p>
          <p className="text-sm text-muted-foreground">
            {format(parseISO(booking.startTime), 'h:mm a')} &ndash;{' '}
            {format(parseISO(booking.endTime), 'h:mm a')}
          </p>
          <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground">
            <span className="font-medium">{booking.inviteeName}</span>
            <span>&middot;</span>
            <span>{eventType?.title || 'Event'}</span>
          </div>
        </div>

        {/* Calendar + Time Slots */}
        <div className="px-6 pb-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Calendar */}
            <div>
              <RescheduleCalendar
                currentMonth={currentMonth}
                onMonthChange={setCurrentMonth}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                availableDates={availableDates}
              />
            </div>

            {/* Time slots */}
            <div>
              {selectedDate ? (
                <div>
                  <div className="mb-2">
                    <p className="text-xs font-semibold text-foreground">
                      {format(selectedDate, 'EEEE, MMMM d')}
                    </p>
                  </div>
                  <TimeSlotsList
                    slots={slots}
                    selectedSlot={selectedSlot}
                    onSelectSlot={handleSelectSlot}
                    isLoading={loadingSlots}
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                  <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center mb-2">
                    <Clock className="size-5 text-muted-foreground/50" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Select a date to see times
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Selected time preview + Confirm */}
        {selectedSlot && selectedDate && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mx-6 mb-2"
          >
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <p className="text-xs font-semibold text-emerald-700 mb-1">New Time</p>
              <p className="text-sm font-medium text-foreground">
                {format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </p>
              <p className="text-sm text-muted-foreground">
                {format(parseISO(selectedSlot.startTime), 'h:mm a')} &ndash;{' '}
                {format(parseISO(selectedSlot.endTime), 'h:mm a')}
              </p>
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <div className="px-6 pb-6 pt-2 flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={rescheduling}
          >
            Cancel
          </Button>
          <Button
            onClick={handleReschedule}
            disabled={!selectedSlot || rescheduling}
            className="text-white bg-emerald-500 hover:bg-emerald-600"
          >
            {rescheduling ? (
              <motion.div
                className="size-4 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <>
                <RefreshCw className="size-4 mr-1.5" />
                Confirm Reschedule
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
