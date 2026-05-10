'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  User,
  Mail,
  FileText,
  ArrowLeft,
  Sun,
  Sunset,
  Moon,
  Video,
  Phone,
  Globe,
  Globe2,
  Flame,
  Check,
  AlertTriangle,
  AlertCircle,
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/lib/store';
import { getEventType, getAvailableSlots, getQuestions, getUser, createBooking } from '@/lib/api';
import type { EventType, TimeSlot, BookingQuestion, User as UserType, Booking } from '@/lib/types';
import { toast } from 'sonner';

// ── Timezone List ───────────────────────────────────────────────────────────
const commonTimezones = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Australia/Sydney',
  'Pacific/Auckland',
  'UTC',
];

// ── Timezone abbreviation helper ─────────────────────────────────────────────
function getTimezoneAbbr(tz: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    });
    const parts = formatter.formatToParts(new Date());
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    return tzPart?.value ?? tz.split('/').pop()?.replace(/_/g, ' ') ?? tz;
  } catch {
    return tz.split('/').pop()?.replace(/_/g, ' ') ?? tz;
  }
}

// ── Step Indicator ───────────────────────────────────────────────────────────
function StepIndicator({ currentStep }: { currentStep: 1 | 2 | 3 }) {
  const steps = [
    { num: 1, label: 'Choose Date' },
    { num: 2, label: 'Choose Time' },
    { num: 3, label: 'Your Details' },
  ];

  // Map internal step to display step:
  // step 1 (no date) → step 1 active
  // step 1 (date selected) → step 2 active
  // step 2 → step 3 active
  const activeStep = currentStep === 2 ? 3 : currentStep === 1 ? 1 : 1;

  return (
    <div className="flex items-center gap-0 mb-6">
      {steps.map((s, i) => {
        const isCompleted = s.num < activeStep;
        const isCurrent = s.num === activeStep;
        return (
          <div key={s.num} className="flex items-center">
            <div className="flex items-center gap-2">
              <motion.div
                className={`flex size-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-400 ${
                  isCurrent
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-800/40'
                    : isCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-muted text-muted-foreground'
                }`}
                animate={isCurrent ? { scale: [1, 1.05, 1] } : {}}
                transition={{ duration: 0.4 }}
              >
                {isCompleted ? (
                  <Check className="size-3.5" />
                ) : (
                  s.num
                )}
              </motion.div>
              <span className={`text-xs font-medium hidden sm:inline transition-colors duration-300 ${
                isCurrent ? 'text-emerald-600 dark:text-emerald-400' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
              }`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="step-connector mx-2 completed" />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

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

function getLocationIcon(location: string | null) {
  if (!location) return <MapPin className="size-4" />;
  const l = location.toLowerCase();
  if (l.includes('zoom') || l.includes('meet') || l.includes('teams') || l.includes('http'))
    return <Video className="size-4" />;
  if (l.includes('phone') || l.includes('call')) return <Phone className="size-4" />;
  return <MapPin className="size-4" />;
}

// ── Calendar Component ──────────────────────────────────────────────────────

function BookingCalendar({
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
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(subMonths(currentMonth, 1))}
          className="size-8"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <h3 className="text-sm font-semibold text-foreground">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(addMonths(currentMonth, 1))}
          className="size-8"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {weekDays.map((d) => (
          <div
            key={d}
            className="flex items-center justify-center h-8 text-xs font-medium text-muted-foreground"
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
                relative flex items-center justify-center h-9 w-full text-sm rounded-md transition-all duration-200
                ${!isCurrentMonth ? 'text-muted-foreground/30' : ''}
                ${isCurrentMonth && isPast ? 'text-muted-foreground/40 line-through' : ''}
                ${isCurrentMonth && !isPast && !isAvailable ? 'text-muted-foreground/40' : ''}
                ${isAvailable && isCurrentMonth ? 'text-foreground font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:shadow-sm cursor-pointer' : ''}
                ${isSelected ? 'bg-emerald-500 text-white font-semibold hover:bg-emerald-600 shadow-sm shadow-emerald-200 dark:shadow-emerald-800/50' : ''}
                ${isTodayDate && !isSelected ? 'ring-1 ring-emerald-400 shadow-sm shadow-emerald-100 dark:shadow-emerald-900/50' : ''}
                disabled:cursor-default
              `}
            >
              {format(day, 'd')}
              {/* Available dot indicator */}
              {isAvailable && isCurrentMonth && !isSelected && !isPast && (
                <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 size-1 rounded-full bg-emerald-400" />
              )}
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
  onSelectSlot,
  mostPopularIndex,
  disabledSlots,
}: {
  label: string;
  icon: React.ElementType;
  groupSlots: TimeSlot[];
  onSelectSlot: (slot: TimeSlot) => void;
  mostPopularIndex?: number;
  disabledSlots?: Set<string>;
}) {
  if (groupSlots.length === 0) return null;
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="size-3.5 text-muted-foreground" />
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {groupSlots.map((slot, idx) => {
          const isPopular = mostPopularIndex !== undefined && idx === mostPopularIndex;
          const isDisabled = disabledSlots?.has(slot.startTime) ?? false;
          return (
            <div key={slot.startTime} className="relative">
              {isPopular && !isDisabled && (
                <Badge className="absolute -top-2 -right-2 z-10 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[8px] font-bold px-1 py-0 border-0 shadow-sm flex items-center gap-0.5">
                  <Flame className="size-2.5" />
                  Popular
                </Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => !isDisabled && onSelectSlot(slot)}
                disabled={isDisabled}
                className={`w-full justify-center text-sm font-medium transition-all duration-200 active:scale-95 ${
                  isDisabled
                    ? 'opacity-40 cursor-not-allowed bg-muted/30 border-muted text-muted-foreground/50 line-through'
                    : isPopular
                      ? 'hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:border-amber-300 dark:hover:border-amber-700 hover:text-amber-700 dark:hover:text-amber-400 border-amber-200 dark:border-amber-800/50'
                      : 'hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-300 dark:hover:border-emerald-700 hover:text-emerald-700 dark:hover:text-emerald-400'
                } hover:shadow-sm`}
              >
                {format(parseISO(slot.startTime), 'h:mm a')}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Time Slots Component ────────────────────────────────────────────────────

function TimeSlotsList({
  slots,
  onSelectSlot,
  isLoading,
  disabledSlots,
}: {
  slots: TimeSlot[];
  onSelectSlot: (slot: TimeSlot) => void;
  isLoading: boolean;
  disabledSlots?: Set<string>;
}) {
  if (isLoading) {
    return (
      <div className="space-y-3 py-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Clock className="size-10 text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">No available times on this date</p>
        <p className="text-xs text-muted-foreground/70 mt-1">Try selecting a different date</p>
      </div>
    );
  }

  const { morning, afternoon, evening } = categorizeSlots(slots);

  // Determine "most popular" slot — typically 10:00 AM or the first afternoon slot
  const allSlots = [...morning, ...afternoon, ...evening];
  const popularHour = 10; // 10 AM is typically most popular
  const popularIdx = allSlots.findIndex((s) => new Date(s.startTime).getHours() === popularHour);
  // Map back to group index
  const popularMorningIdx = popularIdx >= 0 && popularIdx < morning.length ? popularIdx : undefined;
  const popularAfternoonIdx = popularIdx >= morning.length && popularIdx < morning.length + afternoon.length
    ? popularIdx - morning.length : undefined;

  return (
    <ScrollArea className="max-h-80">
      <div className="py-2 pr-3">
        <SlotGroup label="Morning" icon={Sun} groupSlots={morning} onSelectSlot={onSelectSlot} mostPopularIndex={popularMorningIdx} disabledSlots={disabledSlots} />
        <SlotGroup label="Afternoon" icon={Sunset} groupSlots={afternoon} onSelectSlot={onSelectSlot} mostPopularIndex={popularAfternoonIdx} disabledSlots={disabledSlots} />
        <SlotGroup label="Evening" icon={Moon} groupSlots={evening} onSelectSlot={onSelectSlot} disabledSlots={disabledSlots} />
      </div>
    </ScrollArea>
  );
}

// ── Main Booking Page ───────────────────────────────────────────────────────

export default function BookingPage() {
  const { bookingEventTypeSlug, setBookingDate, setBookingSlot, setView, bookingDate, bookingSlot } =
    useAppStore();

  // Data state
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [host, setHost] = useState<UserType | null>(null);
  const [questions, setQuestions] = useState<BookingQuestion[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set());

  // UI state
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(
    bookingDate ? parseISO(bookingDate) : null
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  // Form state
  const [inviteeName, setInviteeName] = useState('');
  const [inviteeEmail, setInviteeEmail] = useState('');
  const [inviteePhone, setInviteePhone] = useState('');
  const [notes, setNotes] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [referralSource, setReferralSource] = useState('');
  const [utmSource, setUtmSource] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [bookAnyway, setBookAnyway] = useState(false);
  const [showTzSelector, setShowTzSelector] = useState(false);
  const tzSelectRef = useRef<HTMLDivElement>(null);

  // ── Conflict check ─────────────────────────────────────────────────────
  const { data: conflictData, isLoading: checkingConflict } = useQuery({
    queryKey: ['bookingConflict', host?.id, bookingSlot?.startTime, bookingSlot?.endTime],
    queryFn: async () => {
      if (!host?.id || !bookingSlot) return { hasConflict: false, conflictingBookings: [] };
      const res = await fetch(
        `/api/bookings/check-conflict?userId=${host.id}&startTime=${encodeURIComponent(bookingSlot.startTime)}&endTime=${encodeURIComponent(bookingSlot.endTime)}`
      );
      if (!res.ok) throw new Error('Conflict check failed');
      return res.json() as Promise<{ hasConflict: boolean; conflictingBookings: Booking[] }>;
    },
    enabled: !!host?.id && !!bookingSlot && step === 2,
    staleTime: 0,
  });

  const hasConflict = conflictData?.hasConflict ?? false;
  const conflictingBookings = conflictData?.conflictingBookings ?? [];

  // Reset bookAnyway when slot changes
  useEffect(() => {
    setBookAnyway(false);
  }, [bookingSlot?.startTime]);

  // Close tz selector when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (tzSelectRef.current && !tzSelectRef.current.contains(e.target as Node)) {
        setShowTzSelector(false);
      }
    }
    if (showTzSelector) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showTzSelector]);

  // ── Capture UTM parameters from URL ──────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const utm = params.get('utm_source');
    if (utm) setUtmSource(utm);
  }, []);

  // ── Fetch event type & host ─────────────────────────────────────────────
  useEffect(() => {
    if (!bookingEventTypeSlug) return;
    let cancelled = false;

    async function load() {
      setLoadingEvent(true);
      try {
        const res = await fetch(`/api/event-types?slug=${bookingEventTypeSlug}`);
        if (!res.ok) throw new Error('Failed to fetch event type');
        const data = await res.json();
        const et = Array.isArray(data) ? data[0] : data;
        if (cancelled) return;
        setEventType(et);

        if (et?.userId) {
          const u = await getUser(et.userId);
          if (!cancelled) setHost(u);
        }

        if (et?.id) {
          const qs = await getQuestions(et.id);
          if (!cancelled) setQuestions(qs);
        }
      } catch {
        if (!cancelled) toast.error('Failed to load event details');
      } finally {
        if (!cancelled) setLoadingEvent(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [bookingEventTypeSlug]);

  // ── Fetch available dates for the current month (batch API) ──────────────
  useEffect(() => {
    if (!eventType || !host) return;
    let cancelled = false;

    async function fetchDatesForMonth() {
      try {
        const monthStr = format(currentMonth, 'yyyy-MM');
        const res = await fetch(
          `/api/slots/batch?eventTypeId=${eventType.id}&month=${monthStr}&userId=${host.id}`
        );
        if (!res.ok) throw new Error('Batch fetch failed');
        const data: { date: string; hasSlots: boolean; slotCount: number }[] = await res.json();

        if (!cancelled) {
          const dateSet = new Set<string>();
          for (const day of data) {
            if (day.hasSlots) dateSet.add(day.date);
          }
          setAvailableDates(dateSet);
        }
      } catch {
        // Silently fail
      }
    }

    fetchDatesForMonth();
    return () => { cancelled = true; };
  }, [eventType, host, currentMonth]);

  // ── Fetch slots for selected date ───────────────────────────────────────
  const fetchSlotsForDate = useCallback(
    async (date: Date) => {
      if (!eventType || !host) return;
      setLoadingSlots(true);
      try {
        const dateStr = format(date, 'yyyy-MM-dd');
        const result = await getAvailableSlots(eventType.id, dateStr, host.id);
        setSlots(result.filter((s) => s.available));
      } catch {
        setSlots([]);
        toast.error('Failed to load time slots');
      } finally {
        setLoadingSlots(false);
      }
    },
    [eventType, host]
  );

  useEffect(() => {
    if (selectedDate) {
      fetchSlotsForDate(selectedDate);
    } else {
      setSlots([]);
    }
  }, [selectedDate, fetchSlotsForDate]);

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleSelectDate = (date: Date) => {
    setSelectedDate(date);
    setBookingDate(format(date, 'yyyy-MM-dd'));
    setBookingSlot(null);
  };

  const handleSelectSlot = (slot: TimeSlot) => {
    setBookingSlot(slot);
    setStep(2);
  };

  const handleBackToStep1 = () => {
    setStep(1);
    setFormErrors({});
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!inviteeName.trim()) errors.name = 'Name is required';
    if (!inviteeEmail.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteeEmail))
      errors.email = 'Invalid email address';

    for (const q of questions) {
      if (q.required && !customAnswers[q.id]?.trim()) {
        errors[`q_${q.id}`] = `${q.label} is required`;
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!eventType || !host || !bookingSlot) return;
    // Block submit if conflict exists and user hasn't confirmed "Book Anyway"
    if (hasConflict && !bookAnyway) return;

    setSubmitting(true);
    try {
      const answers = questions.map((q) => ({
        questionId: q.id,
        answer: customAnswers[q.id] || '',
      }));

      // Combine notes and special requests
      const combinedNotes = [
        notes.trim(),
        specialRequests.trim() ? `Special Requests: ${specialRequests.trim()}` : '',
        inviteePhone.trim() ? `Phone: ${inviteePhone.trim()}` : '',
        referralSource ? `Referral: ${referralSource}` : '',
        utmSource ? `UTM Source: ${utmSource}` : '',
      ].filter(Boolean).join('\n');

      await createBooking({
        eventTypeId: eventType.id,
        hostId: host.id,
        inviteeName: inviteeName.trim(),
        inviteeEmail: inviteeEmail.trim(),
        startTime: bookingSlot.startTime,
        endTime: bookingSlot.endTime,
        timezone,
        notes: combinedNotes || undefined,
        answers,
      });

      toast.success('Booking created successfully!');
      setView('booking-confirmation');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const eventColor = eventType?.color || '#10B981';
  const minNotice = eventType?.minNotice || 0;

  // ── Compute disabled slots based on minimum notice ──────────────────────────
  const disabledSlots = useMemo(() => {
    if (minNotice <= 0) return new Set<string>();
    const now = new Date();
    const minNoticeMs = minNotice * 60 * 1000; // minNotice is in minutes
    const earliestAllowed = new Date(now.getTime() + minNoticeMs);
    const disabled = new Set<string>();
    for (const slot of slots) {
      const slotStart = new Date(slot.startTime);
      if (slotStart < earliestAllowed) {
        disabled.add(slot.startTime);
      }
    }
    return disabled;
  }, [slots, minNotice]);

  // ── Format minimum notice for display ──────────────────────────────────────
  const minNoticeLabel = useMemo(() => {
    if (minNotice <= 0) return '';
    if (minNotice < 60) return `${minNotice} minutes`;
    if (minNotice < 1440) return `${minNotice / 60} hour${minNotice / 60 > 1 ? 's' : ''}`;
    if (minNotice === 1440) return '24 hours';
    return `${minNotice / 1440} day${minNotice / 1440 > 1 ? 's' : ''}`;
  }, [minNotice]);

  // ── Loading state ───────────────────────────────────────────────────────
  if (loadingEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <motion.div
            className="size-12 rounded-full border-4 border-emerald-200 border-t-emerald-500"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <p className="text-sm text-muted-foreground">Loading booking page...</p>
        </div>
      </div>
    );
  }

  if (!eventType) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Event Not Found</h2>
          <p className="text-muted-foreground text-sm">
            This booking link may be invalid or the event has been removed.
          </p>
        </div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl lg:my-8 lg:rounded-2xl lg:shadow-xl lg:overflow-hidden lg:border">
        <div className="flex flex-col lg:flex-row lg:min-h-[640px]">
          {/* ── Left Panel ─────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="relative overflow-hidden px-5 py-6 sm:px-6 sm:py-8 lg:w-[340px] lg:shrink-0 lg:px-8 lg:py-10 text-white backdrop-blur-sm"
            style={{ backgroundColor: eventColor }}
          >
            {/* Decorative circles */}
            <div className="absolute -top-12 -right-12 size-40 rounded-full bg-white/10" />
            <div className="absolute -bottom-8 -left-8 size-28 rounded-full bg-white/10" />

            <div className="relative z-10 space-y-5">
              {/* Host avatar & name */}
              {host && (
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 border-2 border-white/30">
                    {host.avatarUrl ? (
                      <AvatarImage src={host.avatarUrl} alt={host.name} />
                    ) : (
                      <AvatarFallback className="bg-white/20 text-white text-sm font-semibold">
                        {getInitials(host.name)}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <span className="text-sm font-medium opacity-90">{host.name}</span>
                </div>
              )}

              <Separator className="bg-white/20" />

              {/* Event title */}
              <h1 className="text-xl sm:text-2xl font-bold leading-tight">{eventType.title}</h1>

              {/* Duration badge */}
              <div className="flex items-center gap-2">
                <Clock className="size-4 opacity-80" />
                <span className="text-sm font-medium opacity-90">
                  {eventType.duration} min meeting
                </span>
              </div>

              {/* Location */}
              {eventType.location && (
                <div className="flex items-center gap-2">
                  {getLocationIcon(eventType.location)}
                  <span className="text-sm opacity-90 truncate max-w-[240px]">
                    {eventType.location}
                  </span>
                </div>
              )}

              {/* Description */}
              {eventType.description && (
                <>
                  <Separator className="bg-white/20" />
                  <p className="text-sm opacity-80 leading-relaxed">{eventType.description}</p>
                </>
              )}

              {/* Timezone hint - enhanced with abbreviation */}
              <div className="pt-2">
                <div className="flex items-center gap-1.5">
                  <Globe2 className="size-3.5 opacity-70" />
                  <span className="text-xs opacity-80 font-medium">
                    {getTimezoneAbbr(timezone)}
                  </span>
                  <span className="text-xs opacity-50">
                    · {timezone.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── Right Panel ────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex-1 bg-card p-4 sm:p-6 lg:p-8"
          >
            {/* Step Indicator */}
            <StepIndicator currentStep={step} />

            {/* Timezone Display - Enhanced */}
            <div className="mb-4 sm:mb-6" ref={tzSelectRef}>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 px-2.5 py-1.5">
                  <Globe2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {getTimezoneAbbr(timezone)}
                  </span>
                  <span className="text-[10px] text-emerald-600/70 dark:text-emerald-400/60 hidden sm:inline">
                    {timezone.replace(/_/g, ' ')}
                  </span>
                </div>
                {!showTzSelector ? (
                  <button
                    onClick={() => setShowTzSelector(true)}
                    className="text-[11px] font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors underline-offset-2 hover:underline"
                  >
                    Change timezone
                  </button>
                ) : (
                  <Select value={timezone} onValueChange={(v) => { setTimezone(v); setShowTzSelector(false); }}>
                    <SelectTrigger className="w-[220px] h-7 text-xs">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {commonTimezones.map((tz) => (
                        <SelectItem key={tz} value={tz} className="text-xs">
                          <span className="flex items-center gap-2">
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{getTimezoneAbbr(tz)}</span>
                            <span className="text-muted-foreground">{tz.replace(/_/g, ' ')}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {/* ── Step 1: Select Date & Time ──────────────────────────── */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                >
                  <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4">
                    Select a Date & Time
                  </h2>

                  {/* Minimum Notice Banner */}
                  {minNotice > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 px-3 py-2"
                    >
                      <Clock className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        Bookings require at least {minNoticeLabel} advance notice
                      </p>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    {/* Calendar */}
                    <div>
                      <BookingCalendar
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
                          <div className="mb-3">
                            <p className="text-sm font-semibold text-foreground">
                              {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                            </p>
                          </div>
                          <TimeSlotsList
                            slots={slots}
                            onSelectSlot={handleSelectSlot}
                            isLoading={loadingSlots}
                            disabledSlots={disabledSlots}
                          />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                          <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                            <Clock className="size-7 text-muted-foreground/50" />
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Select a date to see available times
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── Step 2: Enter Details ───────────────────────────────── */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 30 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                >
                  {/* Back button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleBackToStep1}
                    className="mb-4 -ml-2 text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="size-4 mr-1" />
                    Back
                  </Button>

                  {/* Conflict Warning Banner */}
                  {hasConflict && !bookAnyway && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -8, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mb-4 rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50/80 dark:bg-rose-950/20 overflow-hidden"
                    >
                      <div className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-900/40">
                            <AlertTriangle className="size-4 text-rose-600 dark:text-rose-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                              This time slot conflicts with an existing booking
                            </p>
                            <p className="text-xs text-rose-600/80 dark:text-rose-400/70 mt-0.5">
                              The following booking{conflictingBookings.length > 1 ? 's' : ''} overlap with your selected time:
                            </p>
                            <div className="mt-2 space-y-1.5">
                              {conflictingBookings.map((cb) => (
                                <div
                                  key={cb.id}
                                  className="flex items-center gap-2 rounded-lg bg-white/80 dark:bg-rose-900/20 px-2.5 py-1.5 border border-rose-200/50 dark:border-rose-800/30"
                                >
                                  <span
                                    className="size-2 shrink-0 rounded-full"
                                    style={{ backgroundColor: cb.eventType?.color ?? '#10B981' }}
                                  />
                                  <span className="text-xs font-medium text-rose-900 dark:text-rose-200 truncate">
                                    {cb.inviteeName}
                                  </span>
                                  <span className="text-[10px] text-rose-600/70 dark:text-rose-400/60">
                                    {cb.eventType?.title}
                                  </span>
                                  <span className="text-[10px] text-rose-600/60 dark:text-rose-400/50 ml-auto shrink-0">
                                    {format(parseISO(cb.startTime), 'h:mm a')} – {format(parseISO(cb.endTime), 'h:mm a')}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-3 flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setBookAnyway(true)}
                                className="h-7 text-xs border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/30"
                              >
                                Book Anyway
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={handleBackToStep1}
                                className="h-7 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/30"
                              >
                                Choose Different Time
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Book Anyway confirmation banner */}
                  {hasConflict && bookAnyway && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 px-3 py-2"
                    >
                      <AlertCircle className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                        Overbooking confirmed — this booking will overlap with {conflictingBookings.length} existing booking{conflictingBookings.length > 1 ? 's' : ''}
                      </p>
                      <button
                        onClick={() => setBookAnyway(false)}
                        className="ml-auto text-[10px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        Cancel
                      </button>
                    </motion.div>
                  )}

                  {/* Selected date/time display - mini preview card */}
                  {bookingSlot && selectedDate && (
                    <div className="mb-6 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 border border-emerald-200/60 dark:border-emerald-800/40 shadow-sm relative overflow-hidden">
                      {/* Decorative accent */}
                      <div className="absolute -right-4 -top-4 size-16 rounded-full bg-emerald-200/20 dark:bg-emerald-800/10" />
                      <div className="flex items-center gap-3 relative z-10">
                        <div
                          className="size-12 rounded-xl flex flex-col items-center justify-center text-white font-bold shrink-0 shadow-md"
                          style={{ backgroundColor: eventColor }}
                        >
                          <span className="text-xs font-medium opacity-80">{format(selectedDate, 'MMM')}</span>
                          <span className="text-lg leading-none">{format(selectedDate, 'd')}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                          </p>
                          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                            <Clock className="size-3.5 text-emerald-500" />
                            {format(parseISO(bookingSlot.startTime), 'h:mm a')} &ndash;{' '}
                            {format(parseISO(bookingSlot.endTime), 'h:mm a')}
                          </p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                            {eventType.duration} min meeting
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <h2 className="text-base sm:text-lg font-semibold text-foreground mb-4 sm:mb-6">Enter Details</h2>

                  <div className="space-y-4 w-full max-w-md">
                    {/* Name */}
                    <div className="space-y-1.5">
                      <Label htmlFor="invitee-name" className="text-sm">
                        Name <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          id="invitee-name"
                          placeholder="Your name"
                          value={inviteeName}
                          onChange={(e) => setInviteeName(e.target.value)}
                          className="pl-9"
                          aria-invalid={!!formErrors.name}
                        />
                      </div>
                      {formErrors.name && (
                        <p className="text-xs text-destructive">{formErrors.name}</p>
                      )}
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <Label htmlFor="invitee-email" className="text-sm">
                        Email <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          id="invitee-email"
                          type="email"
                          placeholder="you@example.com"
                          value={inviteeEmail}
                          onChange={(e) => setInviteeEmail(e.target.value)}
                          className="pl-9"
                          aria-invalid={!!formErrors.email}
                        />
                      </div>
                      {formErrors.email && (
                        <p className="text-xs text-destructive">{formErrors.email}</p>
                      )}
                    </div>

                    {/* Phone Number (optional) */}
                    <div className="space-y-1.5">
                      <Label htmlFor="invitee-phone" className="text-sm">
                        Phone Number <span className="text-muted-foreground font-normal">(optional)</span>
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          id="invitee-phone"
                          type="tel"
                          placeholder="+1 (555) 000-0000"
                          value={inviteePhone}
                          onChange={(e) => setInviteePhone(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                    </div>

                    {/* How did you hear about us? */}
                    <div className="space-y-1.5">
                      <Label htmlFor="referral-source" className="text-sm">
                        How did you hear about us? <span className="text-muted-foreground font-normal">(optional)</span>
                      </Label>
                      <Select value={referralSource} onValueChange={setReferralSource}>
                        <SelectTrigger className="w-full h-8 text-xs">
                          <SelectValue placeholder="Select an option" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="google">Google</SelectItem>
                          <SelectItem value="friend">Friend</SelectItem>
                          <SelectItem value="social-media">Social Media</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1.5">
                      <Label htmlFor="notes" className="text-sm">
                        Notes <span className="text-muted-foreground font-normal">(optional)</span>
                      </Label>
                      <Textarea
                        id="notes"
                        placeholder="Share anything that will help prepare for our meeting"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                      />
                    </div>

                    {/* Special Requests */}
                    <div className="space-y-1.5">
                      <Label htmlFor="special-requests" className="text-sm">
                        Special Requests <span className="text-muted-foreground font-normal">(optional)</span>
                      </Label>
                      <Textarea
                        id="special-requests"
                        placeholder="Any special accommodations or requests..."
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        rows={2}
                      />
                    </div>

                    {/* Custom Questions */}
                    {questions.length > 0 && (
                      <>
                        <Separator className="my-2" />
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Additional Questions
                        </p>
                        {questions.map((q) => (
                          <div key={q.id} className="space-y-1.5">
                            <Label htmlFor={`q-${q.id}`} className="text-sm">
                              {q.label}{' '}
                              {q.required && <span className="text-destructive">*</span>}
                            </Label>
                            {q.type === 'textarea' ? (
                              <Textarea
                                id={`q-${q.id}`}
                                placeholder={`Enter ${q.label.toLowerCase()}`}
                                value={customAnswers[q.id] || ''}
                                onChange={(e) =>
                                  setCustomAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: e.target.value,
                                  }))
                                }
                                rows={3}
                                aria-invalid={!!formErrors[`q_${q.id}`]}
                              />
                            ) : q.type === 'select' && q.options ? (
                              <div className="flex flex-wrap gap-2">
                                {q.options.split(',').map((opt) => (
                                  <Button
                                    key={opt.trim()}
                                    type="button"
                                    variant={
                                      customAnswers[q.id] === opt.trim() ? 'default' : 'outline'
                                    }
                                    size="sm"
                                    onClick={() =>
                                      setCustomAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: opt.trim(),
                                      }))
                                    }
                                    className="text-xs"
                                    style={
                                      customAnswers[q.id] === opt.trim()
                                        ? { backgroundColor: eventColor }
                                        : undefined
                                    }
                                  >
                                    {opt.trim()}
                                  </Button>
                                ))}
                              </div>
                            ) : (
                              <Input
                                id={`q-${q.id}`}
                                type={q.type === 'phone' ? 'tel' : 'text'}
                                placeholder={`Enter ${q.label.toLowerCase()}`}
                                value={customAnswers[q.id] || ''}
                                onChange={(e) =>
                                  setCustomAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: e.target.value,
                                  }))
                                }
                                aria-invalid={!!formErrors[`q_${q.id}`]}
                              />
                            )}
                            {formErrors[`q_${q.id}`] && (
                              <p className="text-xs text-destructive">
                                {formErrors[`q_${q.id}`]}
                              </p>
                            )}
                          </div>
                        ))}
                      </>
                    )}

                    {/* Submit */}
                    <Button
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="w-full mt-4 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.01] active:scale-95 btn-flash"
                      size="lg"
                      style={{ backgroundColor: eventColor }}
                    >
                      {submitting ? (
                        <motion.div
                          className="size-5 rounded-full border-2 border-white/30 border-t-white"
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                        />
                      ) : (
                        <>
                          <FileText className="size-4 mr-1" />
                          Schedule Event
                        </>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
