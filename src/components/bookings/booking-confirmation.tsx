'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  User,
  Mail,
  FileText,
  ExternalLink,
  CalendarPlus,
  Share2,
  Copy,
  Check,
  MailOpen,
  Timer,
} from 'lucide-react';
import { format, parseISO, differenceInSeconds } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { getBooking, getEventType } from '@/lib/api';
import type { Booking, EventType } from '@/lib/types';

// ── Enhanced Confetti with Physics ──────────────────────────────────────────
interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rotation: number;
  rotationSpeed: number;
  shape: 'circle' | 'square' | 'triangle' | 'star';
  opacity: number;
  gravity: number;
  drag: number;
}

function ConfettiParticles() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const colors = ['#10B981', '#14B8A6', '#6EE7B7', '#F59E0B', '#A7F3D0', '#34D399', '#059669', '#ECFDF5'];
    const shapes: Particle['shape'][] = ['circle', 'square', 'triangle', 'star'];

    const initial: Particle[] = Array.from({ length: 40 }).map((_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.8;
      const speed = 4 + Math.random() * 8;
      return {
        id: i,
        x: 50 + (Math.random() - 0.5) * 20,
        y: 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 7,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 15,
        shape: shapes[i % shapes.length],
        opacity: 1,
        gravity: 0.15 + Math.random() * 0.1,
        drag: 0.98 + Math.random() * 0.015,
      };
    });

    setParticles(initial);

    let frameId: number;
    let frame = 0;

    function animate() {
      frame++;
      setParticles((prev) =>
        prev.map((p) => {
          const newVx = p.vx * p.drag;
          const newVy = (p.vy + p.gravity) * p.drag;
          return {
            ...p,
            x: p.x + newVx * 0.3,
            y: p.y + newVy * 0.3,
            vx: newVx,
            vy: newVy,
            rotation: p.rotation + p.rotationSpeed,
            opacity: Math.max(0, p.opacity - 0.008),
          };
        }),
      );

      if (frame < 180) {
        frameId = requestAnimationFrame(animate);
      }
    }

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const renderShape = (p: Particle) => {
    const style: React.CSSProperties = {
      position: 'absolute',
      left: `${p.x}%`,
      top: `${p.y}%`,
      width: p.size,
      height: p.size,
      backgroundColor: p.color,
      opacity: p.opacity,
      transform: `rotate(${p.rotation}deg)`,
      pointerEvents: 'none',
    };

    switch (p.shape) {
      case 'circle':
        return <div style={{ ...style, borderRadius: '50%' }} />;
      case 'square':
        return <div style={{ ...style, borderRadius: '1px' }} />;
      case 'triangle':
        return (
          <div
            style={{
              ...style,
              backgroundColor: 'transparent',
              width: 0,
              height: 0,
              borderLeft: `${p.size / 2}px solid transparent`,
              borderRight: `${p.size / 2}px solid transparent`,
              borderBottom: `${p.size}px solid ${p.color}`,
            }}
          />
        );
      case 'star':
        return (
          <div style={{ ...style, borderRadius: '2px', clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }} />
        );
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {particles.map((p) => (
        <div key={p.id}>{renderShape(p)}</div>
      ))}
    </div>
  );
}

// ── Countdown Timer ──────────────────────────────────────────────────────────
function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const target = parseISO(targetDate);
    const interval = setInterval(() => {
      const now = new Date();
      const diff = differenceInSeconds(target, now);
      if (diff <= 0) {
        clearInterval(interval);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / 86400),
        hours: Math.floor((diff % 86400) / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60,
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  const units = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hours', value: timeLeft.hours },
    { label: 'Min', value: timeLeft.minutes },
    { label: 'Sec', value: timeLeft.seconds },
  ];

  return (
    <div className="flex items-center gap-2 justify-center">
      {units.map((u, i) => (
        <div key={u.label} className="flex items-center gap-2">
          <div className="flex flex-col items-center">
            <motion.span
              key={u.value}
              initial={{ y: -4, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400"
            >
              {String(u.value).padStart(2, '0')}
            </motion.span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{u.label}</span>
          </div>
          {i < units.length - 1 && (
            <span className="text-lg font-bold text-muted-foreground/40 mb-3">:</span>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Share Section ────────────────────────────────────────────────────────────
function ShareSection({ bookingId, eventTitle, startTime }: { bookingId: string; eventTitle: string; startTime: string }) {
  const [copied, setCopied] = useState(false);

  const bookingUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/booking/${bookingId}`;

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }, [bookingUrl]);

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`Booking Confirmation: ${eventTitle}`);
    const body = encodeURIComponent(
      `Hi,\n\nI've booked a meeting "${eventTitle}" scheduled for ${format(parseISO(startTime), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}.\n\nView booking details: ${bookingUrl}\n\nBest regards`
    );
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.1 }}
    >
      <Card className="border-0 shadow-sm bg-card/80 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Share2 className="size-4 text-emerald-500" />
            <p className="text-sm font-semibold text-foreground">Share this booking</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 border border-border/50 mb-3">
            <span className="flex-1 truncate text-xs font-medium text-foreground">{bookingUrl}</span>
            <button
              onClick={handleCopyLink}
              className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-emerald-600"
            >
              {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
            </button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="flex-1 gap-2 text-xs transition-all duration-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-200 dark:hover:border-emerald-700 hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEmailShare}
              className="flex-1 gap-2 text-xs transition-all duration-200 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:border-teal-200 dark:hover:border-teal-700 hover:text-teal-700 dark:hover:text-teal-400"
            >
              <MailOpen className="size-3.5" />
              Email
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function BookingConfirmation() {
  const { selectedBookingId, bookingSlot, bookingDate, bookingEventTypeSlug } = useAppStore();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // Try to fetch the most recent booking first
        if (selectedBookingId) {
          const b = await getBooking(selectedBookingId);
          setBooking(b);
          if (b?.eventTypeId) {
            const et = await getEventType(b.eventTypeId);
            setEventType(et);
          }
        } else if (bookingEventTypeSlug) {
          // Fetch event type info for display
          const res = await fetch(`/api/event-types?slug=${bookingEventTypeSlug}`);
          if (res.ok) {
            const data = await res.json();
            const et = Array.isArray(data) ? data[0] : data;
            setEventType(et);
          }
        }
      } catch {
        // We'll use store data as fallback
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedBookingId, bookingEventTypeSlug]);

  // Determine display values from booking or store
  const displayTitle = eventType?.title || 'Meeting';
  const displayDuration = eventType?.duration || 30;
  const displayColor = eventType?.color || '#10B981';
  const displayLocation = eventType?.location || booking?.eventType?.location;
  const displayNotes = booking?.notes || '';
  const displayInviteeName = booking?.inviteeName || '';
  const displayInviteeEmail = booking?.inviteeEmail || '';
  const displayStartTime = booking?.startTime || bookingSlot?.startTime;
  const displayEndTime = booking?.endTime || bookingSlot?.endTime;
  const displayDate = bookingDate || (booking?.startTime ? format(parseISO(booking.startTime), 'yyyy-MM-dd') : '');
  const displayTimezone = booking?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;

  // ── Google Calendar link ───────────────────────────────────────────────
  const googleCalendarUrl = () => {
    if (!displayStartTime || !displayEndTime) return '#';
    const start = format(parseISO(displayStartTime), "yyyyMMdd'T'HHmmss");
    const end = format(parseISO(displayEndTime), "yyyyMMdd'T'HHmmss");
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: displayTitle,
      dates: `${start}/${end}`,
      details: `Booked via Bookings\n${displayNotes ? `Notes: ${displayNotes}` : ''}`,
      location: displayLocation || '',
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  // ── Outlook link ───────────────────────────────────────────────────────
  const outlookCalendarUrl = () => {
    if (!displayStartTime || !displayEndTime) return '#';
    const start = format(parseISO(displayStartTime), "yyyy-MM-dd'T'HH:mm:ss");
    const end = format(parseISO(displayEndTime), "yyyy-MM-dd'T'HH:mm:ss");
    const params = new URLSearchParams({
      path: '/calendar/action/compose',
      rru: 'addevent',
      subject: displayTitle,
      startdt: start,
      enddt: end,
      body: displayNotes || '',
      location: displayLocation || '',
    });
    return `https://outlook.live.com/calendar/0/action/compose?${params.toString()}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          className="size-12 rounded-full border-4 border-emerald-200 border-t-emerald-500"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 dark:from-emerald-950/20 via-background to-background flex items-center justify-center p-4 relative overflow-hidden">
      <ConfettiParticles />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-lg"
      >
        {/* ── Success Icon ──────────────────────────────────────────────── */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
            className="inline-flex"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.4 }}
              className="relative"
            >
              <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping" style={{ animationDuration: '2s' }} />
              <CheckCircle2 className="size-20 text-emerald-500 relative z-10" strokeWidth={1.5} />
            </motion.div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-400 bg-clip-text text-transparent mt-4"
          >
            You&apos;re booked!
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-muted-foreground mt-2"
          >
            A confirmation email has been sent to{' '}
            <span className="font-medium text-foreground">{displayInviteeEmail || 'your email'}</span>
          </motion.p>
        </div>

        {/* ── Countdown Timer ───────────────────────────────────────────── */}
        {displayStartTime && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
            className="mb-6"
          >
            <Card className="border-0 shadow-sm bg-card/80 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Timer className="size-4 text-emerald-500" />
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Time until your meeting
                  </p>
                </div>
                <CountdownTimer targetDate={displayStartTime} />
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── Booking Details Card ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <Card className="overflow-hidden shadow-lg border-0 bg-card relative">
            {/* Animated gradient border */}
            <div className="absolute inset-0 rounded-xl pointer-events-none" style={{ padding: '1.5px' }}>
              <motion.div
                className="absolute inset-0 rounded-xl"
                style={{
                  background: `linear-gradient(135deg, ${displayColor}, #14B8A6, #8B5CF6, ${displayColor})`,
                  backgroundSize: '300% 300%',
                }}
                animate={{ backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
              />
              <div className="absolute inset-[1.5px] rounded-xl bg-card" />
            </div>

            <div className="relative z-10">
              {/* Color accent bar */}
              <div className="h-1.5 rounded-t-xl" style={{ backgroundColor: displayColor }} />

              <CardContent className="p-6 space-y-4">
                {/* Event title with color dot */}
                <div className="flex items-start gap-3">
                  <div
                    className="size-3 rounded-full shrink-0 mt-1.5"
                    style={{ backgroundColor: displayColor }}
                  />
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">{displayTitle}</h2>
                    <Badge variant="secondary" className="mt-1">
                      <Clock className="size-3 mr-1" />
                      {displayDuration} min
                    </Badge>
                  </div>
                </div>

                <Separator />

                {/* Date & Time */}
                {displayStartTime && (
                  <div className="flex items-start gap-3">
                    <Calendar className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {displayDate
                          ? format(parseISO(displayDate), 'EEEE, MMMM d, yyyy')
                          : format(parseISO(displayStartTime), 'EEEE, MMMM d, yyyy')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {format(parseISO(displayStartTime), 'h:mm a')} &ndash;{' '}
                        {displayEndTime ? format(parseISO(displayEndTime), 'h:mm a') : ''} ({displayTimezone})
                      </p>
                    </div>
                  </div>
                )}

                {/* Invitee */}
                {(displayInviteeName || displayInviteeEmail) && (
                  <div className="flex items-start gap-3">
                    <User className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      {displayInviteeName && (
                        <p className="text-sm font-medium text-foreground">{displayInviteeName}</p>
                      )}
                      {displayInviteeEmail && (
                        <p className="text-sm text-muted-foreground">{displayInviteeEmail}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Location */}
                {displayLocation && (
                  <div className="flex items-start gap-3">
                    <MapPin className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <p className="text-sm text-foreground">{displayLocation}</p>
                  </div>
                )}

                {/* Notes */}
                {displayNotes && (
                  <div className="flex items-start gap-3">
                    <FileText className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{displayNotes}</p>
                  </div>
                )}

                <Separator />

                {/* Add to Calendar */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Add to Calendar
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(googleCalendarUrl(), '_blank')}
                      className="gap-2 transition-all duration-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-200 dark:hover:border-emerald-700 hover:text-emerald-700 dark:hover:text-emerald-400 hover:shadow-sm"
                    >
                      <CalendarPlus className="size-3.5" />
                      Google Calendar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(outlookCalendarUrl(), '_blank')}
                      className="gap-2 transition-all duration-200 hover:bg-teal-50 dark:hover:bg-teal-950/50 hover:border-teal-200 dark:hover:border-teal-700 hover:text-teal-700 dark:hover:text-teal-400 hover:shadow-sm"
                    >
                      <ExternalLink className="size-3.5" />
                      Outlook
                    </Button>
                  </div>
                </div>
              </CardContent>
            </div>
          </Card>
        </motion.div>

        {/* ── Share Section ─────────────────────────────────────────────── */}
        {booking?.id && displayStartTime && (
          <div className="mt-4">
            <ShareSection
              bookingId={booking.id}
              eventTitle={displayTitle}
              startTime={displayStartTime}
            />
          </div>
        )}

        {/* ── Reschedule / Cancel link ──────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center mt-6"
        >
          <p className="text-xs text-muted-foreground">
            Need to make changes?{' '}
            <button className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 underline underline-offset-2 font-medium transition-colors">
              Cancel or Reschedule
            </button>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
