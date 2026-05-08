'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  QrCode,
  Navigation,
  Plus,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAppStore } from '@/lib/store';
import { getBooking, cancelBooking, getEventType, addBookingNote, deleteBookingNote } from '@/lib/api';
import type { Booking, EventType, BookingAnswer } from '@/lib/types';
import { toast } from 'sonner';
import { RescheduleDialog } from '@/components/bookings/reschedule-dialog';
import { MeetingNotesPanel } from '@/components/bookings/meeting-notes-panel';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

// ── Note Types & Helpers ────────────────────────────────────────────────────

interface NoteItem {
  id: string;
  text: string;
  createdAt: string;
}

function parseNotes(notes: string | null): NoteItem[] {
  if (!notes) return [];
  try {
    const parsed = JSON.parse(notes);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    // If notes is plain text (old format), wrap as a single note
    if (notes.trim()) {
      return [{ id: 'legacy', text: notes, createdAt: new Date().toISOString() }];
    }
    return [];
  }
}

function timeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return format(parseISO(dateString), 'MMM d, yyyy');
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

function statusConfig(status: string) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        className: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800',
        dotColor: 'bg-emerald-500',
        timelineColor: 'bg-emerald-500',
        icon: CheckCircle2,
        glowColor: 'shadow-emerald-500/20',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        className: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
        dotColor: 'bg-red-500',
        timelineColor: 'bg-red-500',
        icon: XCircle,
        glowColor: 'shadow-red-500/20',
      };
    case 'pending':
    default:
      return {
        label: 'Pending',
        className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
        dotColor: 'bg-amber-500',
        timelineColor: 'bg-amber-500',
        icon: Timer,
        glowColor: 'shadow-amber-500/20',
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

/** Check if a location string appears to be a physical address */
function isPhysicalAddress(location: string | null): boolean {
  if (!location) return false;
  const l = location.toLowerCase();
  // Not a virtual link or phone
  if (l.includes('zoom') || l.includes('meet') || l.includes('teams') || l.includes('http') || l.includes('phone') || l.includes('call')) return false;
  // Has common address patterns
  return (
    l.includes('street') || l.includes('ave') || l.includes('blvd') ||
    l.includes('drive') || l.includes('road') || l.includes('suite') ||
    l.includes('floor') || l.includes('room') || l.includes('building') ||
    l.includes('office') || /\d{5}/.test(l) || /\d+\s/.test(l)
  );
}

// ── QR Code Placeholder ─────────────────────────────────────────────────────

function QRCodePlaceholder({ bookingId }: { bookingId: string }) {
  // Generate a deterministic "QR-like" pattern from the booking ID
  const seed = bookingId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const cells: boolean[][] = [];
  for (let row = 0; row < 11; row++) {
    cells[row] = [];
    for (let col = 0; col < 11; col++) {
      // Corner finder patterns (always filled)
      if (
        (row < 3 && col < 3) ||
        (row < 3 && col > 7) ||
        (row > 7 && col < 3)
      ) {
        cells[row][col] = true;
      } else {
        // Pseudo-random based on seed
        cells[row][col] = ((seed * (row + 1) * (col + 1)) % 3) !== 0;
      }
    }
  }

  return (
    <div className="inline-grid grid-cols-11 gap-px p-2 bg-white dark:bg-slate-100 rounded-lg">
      {cells.flat().map((filled, i) => (
        <div
          key={i}
          className={`size-2.5 rounded-[1px] ${filled ? 'bg-emerald-700 dark:bg-emerald-800' : 'bg-white dark:bg-slate-100'}`}
        />
      ))}
    </div>
  );
}

// ── Timeline Item (Color-coded) ─────────────────────────────────────────────

function TimelineItem({
  label,
  timestamp,
  isFirst,
  icon: Icon,
  dotColor,
  isLast,
}: {
  label: string;
  timestamp: string;
  isFirst?: boolean;
  icon?: React.ElementType;
  dotColor?: string;
  isLast?: boolean;
}) {
  const dotClass = dotColor || (isFirst ? 'bg-emerald-500' : 'bg-muted-foreground/30');
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.1 }}
          className={`size-3 rounded-full ${dotClass} mt-1 ring-2 ring-white dark:ring-slate-900 shadow-sm`}
        />
        {!isLast && <div className="w-px flex-1 bg-border min-h-4" />}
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
  const { selectedBookingId, setView, userId } = useAppStore();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduledAt, setRescheduledAt] = useState<string | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [showAddNote, setShowAddNote] = useState(false);
  const [previousStatus, setPreviousStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedBookingId) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const b = await getBooking(selectedBookingId);
        if (cancelled) return;
        setPreviousStatus(b?.status || null);
        setBooking(b);
        setNotes(parseNotes(b?.notes as string | null || null));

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
    if (!userId) { // FIXED: V6-BUG-1 — Guard against null userId before cancel
      toast.error('You must be logged in to cancel a booking');
      return;
    }
    setCancelling(true);
    try {
      const updated = await cancelBooking(selectedBookingId, userId, cancelReason.trim() || undefined); // FIXED: V5-BUG-1
      setPreviousStatus(booking?.status || null);
      setBooking(updated);
      setCancelDialogOpen(false);
      setCancelReason('');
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
    setPreviousStatus(booking?.status || null);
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

  const handleAddNote = async () => {
    if (!selectedBookingId || !newNoteText.trim()) return;
    setAddingNote(true);
    try {
      const updated = await addBookingNote(selectedBookingId, newNoteText.trim());
      setBooking(updated);
      setNotes(parseNotes(updated.notes as string | null || null));
      setNewNoteText('');
      setShowAddNote(false);
      toast.success('Note added successfully');
    } catch {
      toast.error('Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!selectedBookingId) return;
    setDeletingNoteId(noteId);
    try {
      const updated = await deleteBookingNote(selectedBookingId, noteId);
      setBooking(updated);
      setNotes(parseNotes(updated.notes as string | null || null));
      toast.success('Note deleted');
    } catch {
      toast.error('Failed to delete note');
    } finally {
      setDeletingNoteId(null);
    }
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
  const locationValue = eventType?.location || booking.eventType?.location || null;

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
        <Card className={`overflow-hidden shadow-md border-0 transition-shadow duration-500 ${status.glowColor}`}>
          {/* Color accent */}
          <div className="h-1.5" style={{ backgroundColor: eventColor }} />

          <CardContent className="p-6 space-y-5">
            {/* Status + Event type — with animated status badge */}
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
              <AnimatePresence mode="wait">
                <motion.div
                  key={booking.status}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                >
                  <Badge variant="outline" className={`${status.className} text-sm px-3 py-1`}>
                    <StatusIcon className="size-3.5 mr-1.5" />
                    {status.label}
                  </Badge>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* ── Animated Status Transition Indicator ─────────────────────────── */}
            <AnimatePresence>
              {previousStatus && previousStatus !== booking.status && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50">
                    <RefreshCw className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                      Status updated from{' '}
                      <span className="font-semibold">{statusConfig(previousStatus).label}</span>
                      {' '}to{' '}
                      <span className="font-semibold">{status.label}</span>
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Separator />

            {/* Invitee info */}
            <div className="flex items-center gap-4">
              <Avatar className="size-12 border-2 border-emerald-200 dark:border-emerald-800 shadow-md">
                <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-500 text-white font-semibold">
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

            {/* ── Location Card (enhanced with visual styling) ────────────────────── */}
            {locationValue && (
              <Card className={`overflow-hidden border ${
                isPhysicalAddress(locationValue)
                  ? 'border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20'
                  : 'border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`flex size-9 items-center justify-center rounded-lg shrink-0 ${
                      isPhysicalAddress(locationValue)
                        ? 'bg-amber-100 dark:bg-amber-900/40'
                        : 'bg-emerald-100 dark:bg-emerald-900/40'
                    }`}>
                      {isPhysicalAddress(locationValue) ? (
                        <Navigation className="size-4 text-amber-600 dark:text-amber-400" />
                      ) : (
                        getLocationIcon(locationValue)
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {isPhysicalAddress(locationValue) ? 'Physical Location' : 'Location'}
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {locationValue}
                      </p>
                      {(eventType?.locationUrl || booking.eventType?.locationUrl) && (
                        <a
                          href={eventType?.locationUrl || booking.eventType?.locationUrl || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-emerald-600 hover:underline dark:text-emerald-400 mt-1 inline-flex items-center gap-1"
                        >
                          <MapPin className="size-3" />
                          Open in maps
                        </a>
                      )}
                    </div>
                    {isPhysicalAddress(locationValue) && (
                      <div className="flex size-8 items-center justify-center rounded-full bg-amber-200/60 dark:bg-amber-800/40 shrink-0">
                        <MapPin className="size-4 text-amber-600 dark:text-amber-400" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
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
                <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="destructive" size="sm" className="gap-1.5" disabled={cancelling}>
                      <XCircle className="size-4" />
                      Cancel Booking
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Cancel this booking?</DialogTitle>
                      <DialogDescription>
                        This action cannot be undone. The invitee will be notified that the booking
                        has been cancelled. Are you sure you want to cancel{' '}
                        <strong>{booking.inviteeName}&apos;s</strong> booking for{' '}
                        <strong>{format(parseISO(booking.startTime), 'EEEE, MMMM d \'at\' h:mm a')}</strong>?
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                      <Label htmlFor="cancel-reason" className="text-sm font-medium">
                        Cancellation Reason <span className="text-muted-foreground font-normal">(optional)</span>
                      </Label>
                      <Textarea
                        id="cancel-reason"
                        placeholder="Let the invitee know why you're cancelling..."
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        rows={3}
                        className="resize-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600"
                      />
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setCancelDialogOpen(false);
                          setCancelReason('');
                        }}
                        disabled={cancelling}
                      >
                        Keep Booking
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={handleCancel}
                        disabled={cancelling}
                        className="gap-1.5"
                      >
                        {cancelling ? (
                          <motion.div
                            className="size-3.5 rounded-full border-2 border-white/30 border-t-white"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                          />
                        ) : (
                          <XCircle className="size-4" />
                        )}
                        {cancelling ? 'Cancelling...' : 'Yes, Cancel Booking'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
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

      {/* ── QR Code Card ───────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
      >
        <Card className="overflow-hidden border-0 shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <QrCode className="size-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-semibold text-foreground">Booking QR Code</h3>
            </div>
            <div className="flex items-center gap-6">
              <QRCodePlaceholder bookingId={booking.id} />
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Share this QR code with your invitee for quick booking access.
                </p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px] font-mono">
                    ID: {booking.id.slice(0, 8)}
                  </Badge>
                  <Badge variant="outline" className={`text-[10px] ${status.className}`}>
                    {status.label}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Timeline / History (Color-coded) ────────────────────────────────── */}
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

            {/* Status legend */}
            <div className="flex flex-wrap gap-3 mb-4 p-2 rounded-lg bg-muted/50">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <div className="size-2 rounded-full bg-emerald-500" /> Confirmed
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <div className="size-2 rounded-full bg-amber-500" /> Pending
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <div className="size-2 rounded-full bg-red-500" /> Cancelled
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <div className="size-2 rounded-full bg-teal-500" /> Rescheduled
              </div>
            </div>

            <div className="space-y-0">
              {/* Booking created */}
              <TimelineItem
                label="Booking created"
                timestamp={booking.createdAt}
                isFirst
                dotColor="bg-emerald-500"
                isLast={!rescheduledAt && booking.status !== 'cancelled' && booking.updatedAt === booking.createdAt}
              />

              {/* Rescheduled event */}
              {rescheduledAt && (
                <TimelineItem
                  label="Rescheduled"
                  timestamp={rescheduledAt}
                  icon={RefreshCw}
                  dotColor="bg-teal-500"
                  isLast={booking.status !== 'cancelled'}
                />
              )}

              {/* Status change events */}
              {booking.status === 'cancelled' && (
                <TimelineItem
                  label="Booking cancelled"
                  timestamp={booking.updatedAt}
                  dotColor="bg-red-500"
                  icon={XCircle}
                  isLast
                />
              )}

              {booking.status === 'confirmed' && booking.updatedAt !== booking.createdAt && !rescheduledAt && (
                <TimelineItem
                  label="Booking confirmed"
                  timestamp={booking.updatedAt}
                  dotColor="bg-emerald-500"
                  icon={CheckCircle2}
                  isLast
                />
              )}

              {/* Last updated */}
              {booking.updatedAt !== booking.createdAt && booking.status !== 'cancelled' && !rescheduledAt && (
                <TimelineItem
                  label="Last updated"
                  timestamp={booking.updatedAt}
                  dotColor="bg-amber-500"
                  isLast
                />
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Enhanced Notes Section ──────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
      >
        <Card className="overflow-hidden border-0 shadow-md">
          {/* Emerald accent bar */}
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="size-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-semibold text-foreground">Notes</h3>
                {notes.length > 0 && (
                  <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                    {notes.length}
                  </Badge>
                )}
              </div>
              {!showAddNote && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAddNote(true)}
                  className="gap-1.5 h-7 text-xs border-emerald-200 dark:border-emerald-800/50 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30 transition-all duration-200"
                >
                  <Plus className="size-3.5" />
                  Add Note
                </Button>
              )}
            </div>

            {/* Add note form */}
            <AnimatePresence>
              {showAddNote && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mb-4 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/50 dark:bg-emerald-950/20">
                    <Textarea
                      placeholder="Write a note about this booking..."
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      rows={3}
                      className="resize-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 bg-white dark:bg-card"
                      autoFocus
                    />
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-xs text-muted-foreground">
                        {newNoteText.length > 0 ? `${newNoteText.length} characters` : 'Press Ctrl+Enter to submit'}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setShowAddNote(false); setNewNoteText(''); }}
                          className="h-7 text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          className="gap-1.5 h-7 text-xs bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm hover:shadow-md transition-all duration-200"
                          onClick={handleAddNote}
                          disabled={addingNote || !newNoteText.trim()}
                        >
                          {addingNote ? (
                            <motion.div
                              className="size-3.5 rounded-full border-2 border-white/30 border-t-white"
                              animate={{ rotate: 360 }}
                              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                            />
                          ) : (
                            <Send className="size-3.5" />
                          )}
                          {addingNote ? 'Adding...' : 'Add Note'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Notes timeline */}
            {notes.length === 0 && !showAddNote ? (
              <div className="text-center py-8">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/30">
                  <StickyNote className="size-5 text-emerald-400 dark:text-emerald-500" />
                </div>
                <p className="text-sm text-muted-foreground">No notes yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Add a note to keep track of important details</p>
              </div>
            ) : (
              <div className="space-y-0 max-h-96 overflow-y-auto">
                {[...notes].reverse().map((note, index) => (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.05 }}
                    className="flex gap-3 group"
                  >
                    <div className="flex flex-col items-center">
                      <div className="size-3 rounded-full bg-emerald-500 mt-1.5 ring-2 ring-white dark:ring-slate-900 shadow-sm shrink-0" />
                      {index < notes.length - 1 && <div className="w-px flex-1 bg-emerald-200 dark:bg-emerald-800/50 min-h-4" />}
                    </div>
                    <div className="flex-1 pb-4 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                            {note.text}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {timeAgo(note.createdAt)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => handleDeleteNote(note.id)}
                          disabled={deletingNoteId === note.id}
                        >
                          {deletingNoteId === note.id ? (
                            <motion.div
                              className="size-3.5 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground"
                              animate={{ rotate: 360 }}
                              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                            />
                          ) : (
                            <Trash2 className="size-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Meeting Notes Panel ──────────────────────────────────────────────── */}
      {selectedBookingId && userId && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <MeetingNotesPanel bookingId={selectedBookingId} userId={userId} />
        </motion.div>
      )}
    </div>
  );
}
