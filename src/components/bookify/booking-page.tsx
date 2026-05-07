'use client';

import { useState, useEffect, useCallback } from 'react';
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
import { useAppStore } from '@/lib/store';
import { getEventType, getAvailableSlots, getQuestions, getUser, createBooking } from '@/lib/api';
import type { EventType, TimeSlot, BookingQuestion, User as UserType } from '@/lib/types';
import { toast } from 'sonner';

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
                ${isAvailable && isCurrentMonth ? 'text-foreground font-medium hover:bg-emerald-50 hover:shadow-sm cursor-pointer' : ''}
                ${isSelected ? 'bg-emerald-500 text-white font-semibold hover:bg-emerald-600 shadow-sm shadow-emerald-200' : ''}
                ${isTodayDate && !isSelected ? 'ring-1 ring-emerald-400 shadow-sm shadow-emerald-100' : ''}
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
  onSelectSlot,
}: {
  label: string;
  icon: React.ElementType;
  groupSlots: TimeSlot[];
  onSelectSlot: (slot: TimeSlot) => void;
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
        {groupSlots.map((slot) => (
          <Button
            key={slot.startTime}
            variant="outline"
            size="sm"
            onClick={() => onSelectSlot(slot)}
            className="justify-center text-sm font-medium hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 hover:shadow-sm transition-all duration-200 active:scale-95"
          >
            {format(parseISO(slot.startTime), 'h:mm a')}
          </Button>
        ))}
      </div>
    </div>
  );
}

// ── Time Slots Component ────────────────────────────────────────────────────

function TimeSlotsList({
  slots,
  onSelectSlot,
  isLoading,
}: {
  slots: TimeSlot[];
  onSelectSlot: (slot: TimeSlot) => void;
  isLoading: boolean;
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

  return (
    <ScrollArea className="max-h-80">
      <div className="py-2 pr-3">
        <SlotGroup label="Morning" icon={Sun} groupSlots={morning} onSelectSlot={onSelectSlot} />
        <SlotGroup label="Afternoon" icon={Sunset} groupSlots={afternoon} onSelectSlot={onSelectSlot} />
        <SlotGroup label="Evening" icon={Moon} groupSlots={evening} onSelectSlot={onSelectSlot} />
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

  // Form state
  const [inviteeName, setInviteeName] = useState('');
  const [inviteeEmail, setInviteeEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // ── Fetch event type & host ─────────────────────────────────────────────
  useEffect(() => {
    if (!bookingEventTypeSlug) return;
    let cancelled = false;

    async function load() {
      setLoadingEvent(true);
      try {
        // Fetch event type by iterating slug matching (API expects ID, but we need slug)
        // We'll need to fetch via a slug endpoint. For now, assume slug-based fetch:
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

  // ── Fetch available dates for the current month ─────────────────────────
  useEffect(() => {
    if (!eventType || !host) return;
    let cancelled = false;

    async function fetchDatesForMonth() {
      try {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(currentMonth);
        const dateSet = new Set<string>();

        // Fetch slots for each day in the month to determine which dates have availability
        const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
        const today = startOfDay(new Date());

        // Batch fetch: get all days, but limit to reasonable range
        const fetchPromises = days
          .filter((d) => !isBefore(d, today))
          .map(async (day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            try {
              const daySlots = await getAvailableSlots(eventType.id, dateStr, host.id);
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

    setSubmitting(true);
    try {
      const answers = questions.map((q) => ({
        questionId: q.id,
        answer: customAnswers[q.id] || '',
      }));

      await createBooking({
        eventTypeId: eventType.id,
        hostId: host.id,
        inviteeName: inviteeName.trim(),
        inviteeEmail: inviteeEmail.trim(),
        startTime: bookingSlot.startTime,
        endTime: bookingSlot.endTime,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: notes.trim() || undefined,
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

  const eventColor = eventType.color || '#10B981';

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
            className="relative overflow-hidden px-6 py-8 lg:w-[340px] lg:shrink-0 lg:px-8 lg:py-10 text-white backdrop-blur-sm"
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
              <h1 className="text-2xl font-bold leading-tight">{eventType.title}</h1>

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

              {/* Timezone hint */}
              <div className="pt-2">
                <p className="text-xs opacity-60">
                  🕐 {Intl.DateTimeFormat().resolvedOptions().timeZone}
                </p>
              </div>
            </div>
          </motion.div>

          {/* ── Right Panel ────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex-1 bg-white p-6 lg:p-8"
          >
            <AnimatePresence mode="wait">
              {/* ── Step 1: Select Date & Time ──────────────────────────── */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                >
                  <h2 className="text-lg font-semibold text-foreground mb-6">
                    Select a Date & Time
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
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

                  {/* Selected date/time display */}
                  {bookingSlot && selectedDate && (
                    <div className="mb-6 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 shadow-sm shadow-emerald-100">
                      <div className="flex items-center gap-3">
                        <div
                          className="size-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                          style={{ backgroundColor: eventColor }}
                        >
                          {format(selectedDate, 'd')}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {format(parseISO(bookingSlot.startTime), 'h:mm a')} &ndash;{' '}
                            {format(parseISO(bookingSlot.endTime), 'h:mm a')}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <h2 className="text-lg font-semibold text-foreground mb-6">Enter Details</h2>

                  <div className="space-y-4 max-w-md">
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
                      className="w-full mt-4 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]"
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
