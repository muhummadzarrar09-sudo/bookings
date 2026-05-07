'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  Mail,
  FileText,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Timer,
  Video,
  Phone,
  History,
  RefreshCw,
  Send,
  StickyNote,
  ChevronRight,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useAppStore } from '@/lib/store';
import { getBooking, cancelBooking, getEventType } from '@/lib/api';
import type { Booking, EventType, BookingAnswer } from '@/lib/types';
import { toast } from 'sonner';
import { RescheduleDialog } from '@/components/bookify/reschedule-dialog';
import { Textarea } from '@/components/ui/textarea';

// ── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function statusConfig(status: string) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        className: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        icon: CheckCircle2,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        className: 'bg-red-100 text-red-700 border-red-200',
        icon: XCircle,
      };
    case 'pending':
    default:
      return {
        label: 'Pending',
        className: 'bg-amber-100 text-amber-700 border-amber-200',
        icon: Timer,
      };
  }
}

function getLocationIcon(location: string | null) {
  if (!location) return <MapPin className="size-4" />;
  const l = location.toLowerCase();
  if (l.includes('zoom') || l.includes('meet') || l.includes('teams') || l.includes('http'))
    return <Video className="size-4" />;
  if (l.includes('phone') || l.includes('call')) return <Phone className="size-4" />;
  return <MapPin className="size-4" />;
}

// ── Timeline Item ───────────────────────────────────────────────────────────

function TimelineItem({
  label,
  timestamp,
  isFirst,
  icon: Icon,
  dotColor,
}: {
  label: string;
  timestamp: string;
  isFirst?: boolean;
  icon?: React.ElementType;
  dotColor?: string;
}) {
  const dotClass = dotColor || (isFirst ? 'bg-emerald-500' : 'bg-muted-foreground/30');
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className={`size-2.5 rounded-full ${dotClass} mt-1.5`} />
        <div className="w-px flex-1 bg-border min-h-4" />
      </div>
      <div className="pb-4">
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="size-3.5 text-muted-foreground" />}
          <p className="text-sm font-medium text-foreground">{label}</p>
        </div>
        <p className="text-xs text-muted-foreground">
          {format(parseISO(timestamp), 'MMM d, yyyy \'at\' h:mm a')}
        </p>
      </div>
    </div>
  );
}

// ── Main Booking Detail ─────────────────────────────────────────────────────

export default function BookingDetail() {
  const { selectedBookingId, setView } = useAppStore();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduledAt, setRescheduledAt] = useState<string | null>(null);
  const [hostNotes, setHostNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (!selectedBookingId) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const b = await getBooking(selectedBookingId);
        if (cancelled) return;
        setBooking(b);

        if (b?.eventTypeId) {
          const et = await getEventType(b.eventTypeId);
          if (!cancelled) setEventType(et);
        }
      } catch {
        if (!cancelled) toast.error('Failed to load booking details');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [selectedBookingId]);

  const handleCancel = async () => {
    if (!selectedBookingId) return;
    setCancelling(true);
    try {
      const updated = await cancelBooking(selectedBookingId);
      setBooking(updated);
      toast.success('Booking cancelled successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  const handleReschedule = () => {
    setRescheduleOpen(true);
  };

  const handleRescheduled = (updatedBooking: Booking) => {
    setBooking(updatedBooking);
    setRescheduledAt(new Date().toISOString());
    // Add a rescheduled notification
    const { addNotification } = useAppStore.getState();
    addNotification({
      id: `reschedule-${updatedBooking.id}-${Date.now()}`,
      type: 'booking_rescheduled',
      title: 'Booking Rescheduled',
      description: `${updatedBooking.inviteeName}'s booking has been rescheduled to ${format(parseISO(updatedBooking.startTime), 'MMM d \'at\' h:mm a')}`,
      timestamp: new Date().toISOString(),
      read: false,
      bookingId: updatedBooking.id,
      eventTypeId: updatedBooking.eventTypeId,
    });
  };

  const handleSendReminder = () => {
    toast.success(`Reminder email sent to ${booking?.inviteeName} at ${booking?.inviteeEmail}`, {
      description: 'The invitee will receive an email reminder shortly.',
    });
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    // Simulate saving
    await new Promise((resolve) => setTimeout(resolve, 500));
    setSavingNotes(false);
    toast.success('Note saved successfully');
  };

  // ── Loading state ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 p-6">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-md" />
          <Skeleton className="h-6 w-40" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-2xl mx-auto p-6 text-center">
        <h2 className="text-lg font-semibold">Booking Not Found</h2>
        <p className="text-sm text-muted-foreground mt-2">
          This booking may have been removed or the link is invalid.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => setView('bookings')}>
          Back to Bookings
        </Button>
      </div>
    );
  }

  const status = statusConfig(booking.status);
  const StatusIcon = status.icon;
  const eventColor = eventType?.color || '#10B981';
  const isUpcoming = new Date(booking.startTime) > new Date();
  const canCancel = isUpcoming && booking.status !== 'cancelled';

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      {/* ── Breadcrumb ─────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4">
        <button
          onClick={() => setView('bookings')}
          className="hover:text-foreground transition-colors"
        >
          Bookings
        </button>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground font-medium">Booking Details</span>
      </nav>

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setView('bookings')}
          className="size-9"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-xl font-bold text-foreground">Booking Details</h1>
      </div>

      {/* ── Main Card ────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="overflow-hidden shadow-md border-0">
          {/* Color accent */}
          <div className="h-1.5" style={{ backgroundColor: eventColor }} />

          <CardContent className="p-6 space-y-5">
            {/* Status + Event type */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="size-4 rounded-full shrink-0"
                  style={{ backgroundColor: eventColor }}
                />
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {eventType?.title || 'Event'}
                  </h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Clock className="size-3.5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {eventType?.duration || 30} min
                    </span>
                  </div>
                </div>
              </div>
              <Badge variant="outline" className={`${status.className} text-sm px-3 py-1`}>
                <StatusIcon className="size-3.5 mr-1.5" />
                {status.label}
              </Badge>
            </div>

            <Separator />

            {/* Invitee info */}
            <div className="flex items-center gap-4">
              <Avatar className="size-12">
                <AvatarFallback className="bg-muted text-muted-foreground font-semibold">
                  {getInitials(booking.inviteeName)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {booking.inviteeName}
                </h3>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Mail className="size-3.5" />
                  {booking.inviteeEmail}
                </div>
              </div>
            </div>

            <Separator />

            {/* Date & Time */}
            <div className="flex items-start gap-3">
              <Calendar className="size-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {format(parseISO(booking.startTime), 'EEEE, MMMM d, yyyy')}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format(parseISO(booking.startTime), 'h:mm a')} &ndash;{' '}
                  {format(parseISO(booking.endTime), 'h:mm a')}
                </p>
                <p className="text-xs text-muted-foreground/70 mt-0.5">
                  {booking.timezone}
                </p>
              </div>
            </div>

            {/* Location */}
            {(eventType?.location || booking.eventType?.location) && (
              <div className="flex items-start gap-3">
                {getLocationIcon(eventType?.location || booking.eventType?.location || null)}
                <div>
                  <p className="text-sm font-medium text-foreground">Location</p>
                  <p className="text-sm text-muted-foreground">
                    {eventType?.location || booking.eventType?.location}
                  </p>
                  {(eventType?.locationUrl || booking.eventType?.locationUrl) && (
                    <a
                      href={eventType?.locationUrl || booking.eventType?.locationUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-emerald-600 hover:underline mt-0.5 inline-block"
                    >
                      Join link
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Notes */}
            {booking.notes && (
              <div className="flex items-start gap-3">
                <FileText className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">Notes</p>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {booking.notes}
                  </p>
                </div>
              </div>
            )}

            {/* Custom question answers */}
            {booking.answers && booking.answers.length > 0 && (
              <>
                <Separator />
                <div className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Additional Information
                  </p>
                  {booking.answers.map((answer: BookingAnswer) => (
                    <div key={answer.id} className="flex items-start gap-3">
                      <FileText className="size-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {answer.question?.label || 'Question'}
                        </p>
                        <p className="text-sm text-foreground">{answer.answer}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <Separator />

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              {canCancel && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm" className="gap-1.5" disabled={cancelling}>
                      <XCircle className="size-4" />
                      Cancel Booking
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. The invitee will be notified that the booking
                        has been cancelled. Are you sure you want to cancel{' '}
                        <strong>{booking.inviteeName}&apos;s</strong> booking for{' '}
                        <strong>{format(parseISO(booking.startTime), 'EEEE, MMMM d \'at\' h:mm a')}</strong>?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep Booking</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleCancel}
                        className="bg-destructive text-white hover:bg-destructive/90"
                      >
                        Yes, Cancel Booking
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}

              {isUpcoming && booking.status !== 'cancelled' && (
                <Button variant="outline" size="sm" className="gap-1.5" onClick={handleReschedule}>
                  <RotateCcw className="size-4" />
                  Reschedule
                </Button>
              )}

              {isUpcoming && booking.status !== 'cancelled' && (
                <Button variant="outline" size="sm" className="gap-1.5 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-950/30" onClick={handleSendReminder}>
                  <Send className="size-4" />
                  Send Reminder
                </Button>
              )}
            </div>

            {/* Reschedule Dialog */}
            <RescheduleDialog
              booking={booking}
              eventType={eventType}
              open={rescheduleOpen}
              onOpenChange={setRescheduleOpen}
              onRescheduled={handleRescheduled}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Timeline / History ────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <History className="size-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Timeline</h3>
            </div>

            <div className="space-y-0">
              {/* Booking created */}
              <TimelineItem
                label="Booking created"
                timestamp={booking.createdAt}
                isFirst
              />

              {/* Rescheduled event */}
              {rescheduledAt && (
                <TimelineItem
                  label="Rescheduled"
                  timestamp={rescheduledAt}
                  icon={RefreshCw}
                  dotColor="bg-amber-500"
                />
              )}

              {/* Status change events */}
              {booking.status === 'cancelled' && (
                <TimelineItem
                  label="Booking cancelled"
                  timestamp={booking.updatedAt}
                />
              )}

              {booking.status === 'confirmed' && booking.updatedAt !== booking.createdAt && !rescheduledAt && (
                <TimelineItem
                  label="Booking confirmed"
                  timestamp={booking.updatedAt}
                />
              )}

              {/* Last updated */}
              {booking.updatedAt !== booking.createdAt && booking.status !== 'cancelled' && !rescheduledAt && (
                <TimelineItem
                  label="Last updated"
                  timestamp={booking.updatedAt}
                />
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Add Note Section ──────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
      >
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <StickyNote className="size-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-semibold text-foreground">Host Notes</h3>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Add private notes about this booking. Only you can see these notes.
            </p>
            <Textarea
              placeholder="Add a note about this booking..."
              value={hostNotes}
              onChange={(e) => setHostNotes(e.target.value)}
              rows={3}
              className="resize-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800"
            />
            <div className="flex items-center justify-between mt-3">
              <p className="text-xs text-muted-foreground">
                {hostNotes.length > 0 ? `${hostNotes.length} characters` : 'No notes yet'}
              </p>
              <Button
                size="sm"
                className="gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm hover:shadow-md transition-all duration-200"
                onClick={handleSaveNotes}
                disabled={savingNotes || !hostNotes.trim()}
              >
                {savingNotes ? (
                  <motion.div
                    className="size-3.5 rounded-full border-2 border-white/30 border-t-white"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                  />
                ) : (
                  <StickyNote className="size-3.5" />
                )}
                {savingNotes ? 'Saving...' : 'Save Note'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
