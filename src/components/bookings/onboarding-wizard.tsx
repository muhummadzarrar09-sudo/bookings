'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getUser,
  updateUser,
  createEventType,
  updateAvailability,
  getEventTypes,
} from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Rocket,
  User,
  Calendar,
  Clock,
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  PartyPopper,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Timezone options ─────────────────────────────────────────────────────────
const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HT)' },
  { value: 'Europe/London', label: 'Greenwich Mean Time (GMT)' },
  { value: 'Europe/Berlin', label: 'Central European Time (CET)' },
  { value: 'Europe/Helsinki', label: 'Eastern European Time (EET)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
  { value: 'Asia/Dubai', label: 'Gulf Standard Time (GST)' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)' },
  { value: 'Pacific/Auckland', label: 'New Zealand Time (NZT)' },
];

// ── Duration options ──────────────────────────────────────────────────────────
const DURATIONS = [15, 30, 45, 60];

// ── Color presets ─────────────────────────────────────────────────────────────
const COLOR_PRESETS = [
  { value: '#10B981', label: 'Emerald' },
  { value: '#14B8A6', label: 'Teal' },
  { value: '#F59E0B', label: 'Amber' },
  { value: '#EF4444', label: 'Rose' },
  { value: '#8B5CF6', label: 'Violet' },
  { value: '#EC4899', label: 'Pink' },
];

// ── Day labels ────────────────────────────────────────────────────────────────
const DAY_LABELS = [
  { key: 'mon', label: 'Mon', index: 1 },
  { key: 'tue', label: 'Tue', index: 2 },
  { key: 'wed', label: 'Wed', index: 3 },
  { key: 'thu', label: 'Thu', index: 4 },
  { key: 'fri', label: 'Fri', index: 5 },
  { key: 'sat', label: 'Sat', index: 6 },
  { key: 'sun', label: 'Sun', index: 0 },
];

// ── Confetti particles ───────────────────────────────────────────────────────
function ConfettiParticles() {
  const colors = ['#10B981', '#14B8A6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
  const particles = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    color: colors[i % colors.length],
    x: Math.random() * 100,
    delay: Math.random() * 0.8,
    duration: 1.5 + Math.random() * 1.5,
    size: 4 + Math.random() * 8,
    rotation: Math.random() * 360,
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0 }}
          animate={{
            y: '100vh',
            opacity: [1, 1, 0],
            rotate: p.rotation + 720,
            x: `${p.x + (Math.random() - 0.5) * 20}vw`,
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'easeOut',
          }}
          className="absolute rounded-sm"
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            left: 0,
          }}
        />
      ))}
    </div>
  );
}

// ── Step transition variants ─────────────────────────────────────────────────
const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
  }),
};

// ── Main Component ───────────────────────────────────────────────────────────
export function OnboardingWizard() {
  const { userId, setOnboardingCompleted, setView, navigateToBookingPage, setBranding } =
    useAppStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // ── Step state ────────────────────────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const totalSteps = 5;

  // ── Profile form state ────────────────────────────────────────────────────
  const [profileName, setProfileName] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profileTimezone, setProfileTimezone] = useState('America/New_York');

  // ── Event type form state ─────────────────────────────────────────────────
  const [eventName, setEventName] = useState('Quick Chat');
  const [eventDuration, setEventDuration] = useState(30);
  const [eventColor, setEventColor] = useState('#10B981');

  // ── Availability state ────────────────────────────────────────────────────
  const [activeDays, setActiveDays] = useState<Set<string>>(
    new Set(['mon', 'tue', 'wed', 'thu', 'fri'])
  );
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  // ── Completion state ──────────────────────────────────────────────────────
  const [completed, setCompleted] = useState(false);

  // ── Fetch user data ──────────────────────────────────────────────────────
  const { data: userData } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId!),
    enabled: !!userId,
  });

  // ── Mutations ─────────────────────────────────────────────────────────────
  const updateProfileMutation = useMutation({
    mutationFn: (data: { name: string; bio: string; timezone: string }) => {
      if (!userId) throw new Error('Not logged in'); // FIXED: V6-M13
      return updateUser(userId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
    },
  });

  const createEventMutation = useMutation({
    mutationFn: (data: Parameters<typeof createEventType>[0]) => createEventType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types', userId] });
    },
  });

  const updateAvailabilityMutation = useMutation({
    mutationFn: (data: Parameters<typeof updateAvailability>[1]) => {
      if (!userId) throw new Error('Not logged in'); // FIXED: V6-M13
      return updateAvailability(userId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availability', userId] });
    },
  });

  // ── Navigation helpers ────────────────────────────────────────────────────
  const goToStep = (step: number) => {
    setDirection(step > currentStep ? 1 : -1);
    setCurrentStep(step);
  };

  const nextStep = () => {
    if (currentStep < totalSteps - 1) {
      goToStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      goToStep(currentStep - 1);
    }
  };

  const skipStep = () => {
    nextStep();
  };

  // ── Profile completeness ──────────────────────────────────────────────────
  const profileCompleteness = (() => {
    let score = 0;
    if (profileName.trim()) score += 40;
    if (profileBio.trim()) score += 30;
    if (profileTimezone) score += 30;
    return score;
  })();

  // ── Toggle day ────────────────────────────────────────────────────────────
  const toggleDay = (dayKey: string) => {
    setActiveDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayKey)) {
        next.delete(dayKey);
      } else {
        next.add(dayKey);
      }
      return next;
    });
  };

  // ── Apply time to all active days ─────────────────────────────────────────
  const applyTimeToAll = () => {
    toast({
      title: 'Schedule Applied',
      description: `${startTime} - ${endTime} applied to ${activeDays.size} day(s).`,
    });
  };

  // ── Complete onboarding ───────────────────────────────────────────────────
  const completeOnboarding = async () => {
    if (!userId) { // FIXED: V6-M13 — Guard against null userId before onboarding
      toast({ title: 'Error', description: 'You must be logged in to complete onboarding', variant: 'destructive' });
      return;
    }
    try {
      // 1. Update profile
      await updateProfileMutation.mutateAsync({
        name: profileName || 'New User',
        bio: profileBio,
        timezone: profileTimezone,
      });

      // 2. Create first event type
      const newEvent = await createEventMutation.mutateAsync({
        userId,
        title: eventName || 'Quick Chat',
        duration: eventDuration,
        color: eventColor,
        slug: (eventName || 'quick-chat')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
        active: true,
        description: `A ${eventDuration}-minute meeting.`,
      });

      // 3. Update availability
      const schedule = DAY_LABELS.filter((d) => activeDays.has(d.key)).map((d) => ({
        dayOfWeek: d.index,
        startTime,
        endTime,
        active: true,
      }));
      if (schedule.length > 0) {
        await updateAvailabilityMutation.mutateAsync(schedule);
      }

      // 4. Set branding color
      setBranding({ primaryColor: eventColor });

      // 5. Mark onboarding completed
      setOnboardingCompleted(true);
      setCompleted(true);

      toast({
        title: 'Setup Complete!',
        description: 'Your Bookings account is ready to go.',
      });
    } catch (error) {
      toast({
        title: 'Setup Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // ── Progress value ────────────────────────────────────────────────────────
  const progressValue = ((currentStep + 1) / totalSteps) * 100;

  // ── Step content renderers ────────────────────────────────────────────────

  const renderStep1 = () => (
    <div className="flex flex-col items-center text-center py-8 px-4">
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
        className="mb-8 relative"
      >
        <div className="absolute -inset-4 rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-400/20 blur-xl" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30">
          <Rocket className="h-12 w-12 text-white" />
        </div>
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
          className="absolute -top-2 -right-2"
        >
          <Sparkles className="h-6 w-6 text-amber-400" />
        </motion.div>
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-400"
      >
        Welcome to Bookings!
      </motion.h2>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-4 max-w-md text-muted-foreground leading-relaxed"
      >
        Let&apos;s get you set up in just a few minutes. We&apos;ll walk you through
        setting up your profile, creating your first event type, and configuring
        your availability.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-8 grid grid-cols-3 gap-4 w-full max-w-sm"
      >
        {[
          { icon: User, label: 'Profile', color: 'text-emerald-500' },
          { icon: Calendar, label: 'Event Type', color: 'text-teal-500' },
          { icon: Clock, label: 'Availability', color: 'text-amber-500' },
        ].map((item, i) => (
          <div
            key={item.label}
            className="flex flex-col items-center gap-2 rounded-xl border border-border/50 bg-muted/30 p-4"
          >
            <item.icon className={`h-6 w-6 ${item.color}`} />
            <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
          </div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-10"
      >
        <Button
          onClick={nextStep}
          size="lg"
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 px-8"
        >
          Let&apos;s Get Started
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </motion.div>
    </div>
  );

  const renderStep2 = () => (
    <div className="py-6 px-4">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/10 to-teal-500/10">
          <User className="h-5 w-5 text-emerald-500" />
        </div>
        <div>
          <h3 className="text-xl font-semibold">Set Up Your Profile</h3>
          <p className="text-sm text-muted-foreground">
            Tell people who you are so they can book with confidence.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="profile-name" className="text-sm font-medium">
            Display Name
          </Label>
          <Input
            id="profile-name"
            placeholder="Your name"
            defaultValue={userData?.name || profileName}
            onChange={(e) => setProfileName(e.target.value)}
            className="transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="profile-bio" className="text-sm font-medium">
            Bio <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <textarea
            id="profile-bio"
            placeholder="A short bio to help people know what you do..."
            defaultValue={userData?.bio || profileBio}
            onChange={(e) => setProfileBio(e.target.value)}
            rows={3}
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500 transition-all duration-200 resize-none"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="timezone" className="text-sm font-medium">
            Timezone
          </Label>
          <Select defaultValue={userData?.timezone || profileTimezone} onValueChange={setProfileTimezone}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select timezone" />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => (
                <SelectItem key={tz.value} value={tz.value}>
                  {tz.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Separator />

        {/* Profile completeness indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Profile Completeness</span>
            <span className="text-sm text-muted-foreground">{profileCompleteness}%</span>
          </div>
          <Progress
            value={profileCompleteness}
            className="h-2 [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-emerald-500 [&>[data-slot=progress-indicator]]:to-teal-500"
          />
          {profileCompleteness < 100 && (
            <p className="text-xs text-muted-foreground">
              {profileCompleteness < 50
                ? 'Add your name and timezone to get started.'
                : profileCompleteness < 80
                  ? 'Almost there! Add a bio to stand out.'
                  : 'Looking great! Just a little more to go.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="py-6 px-4">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500/10 to-emerald-500/10">
          <Calendar className="h-5 w-5 text-teal-500" />
        </div>
        <div>
          <h3 className="text-xl font-semibold">Create Your First Event Type</h3>
          <p className="text-sm text-muted-foreground">
            Define what people can book with you.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="event-name" className="text-sm font-medium">
              Event Name
            </Label>
            <Input
              id="event-name"
              placeholder="e.g., Quick Chat, Consultation"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">Duration</Label>
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map((d) => (
                <Button
                  key={d}
                  variant={eventDuration === d ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setEventDuration(d)}
                  className={
                    eventDuration === d
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-0 shadow-sm'
                      : 'hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all'
                  }
                >
                  {d}m
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">Color</Label>
            <div className="flex gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setEventColor(c.value)}
                  className="relative h-9 w-9 rounded-full transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                >
                  {eventColor === c.value && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    >
                      <Check className="h-4 w-4 text-white mx-auto" />
                    </motion.div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Preview card */}
        <div className="flex items-start justify-center">
          <Card className="w-full max-w-xs overflow-hidden border shadow-lg transition-all duration-300 hover:shadow-xl">
            <div className="h-2" style={{ backgroundColor: eventColor }} />
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${eventColor}15` }}
                >
                  <Clock className="h-5 w-5" style={{ color: eventColor }} />
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold truncate">
                    {eventName || 'Quick Chat'}
                  </h4>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {eventDuration} min meeting
                  </p>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                <span>Calendar invite upon booking</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="py-6 px-4">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500/10 to-orange-500/10">
          <Clock className="h-5 w-5 text-amber-500" />
        </div>
        <div>
          <h3 className="text-xl font-semibold">Set Your Availability</h3>
          <p className="text-sm text-muted-foreground">
            When can people book meetings with you?
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Day toggles */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Working Days</Label>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((day) => {
              const isActive = activeDays.has(day.key);
              return (
                <Button
                  key={day.key}
                  variant={isActive ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleDay(day.key)}
                  className={
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white border-0 shadow-sm min-w-[3.5rem]'
                      : 'min-w-[3.5rem] hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all'
                  }
                >
                  {day.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Time selectors */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Start Time</Label>
            <Input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">End Time</Label>
            <Input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Apply to all button */}
        <Button
          variant="outline"
          size="sm"
          onClick={applyTimeToAll}
          className="w-full border-emerald-500/30 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30 dark:border-emerald-800/50 transition-all"
        >
          Apply {startTime} – {endTime} to all {activeDays.size} selected day(s)
        </Button>

        {/* Schedule preview */}
        <div className="rounded-xl border border-border/50 bg-muted/30 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="h-4 w-4 text-emerald-500" />
            <span className="text-sm font-medium">Schedule Preview</span>
          </div>
          <div className="space-y-1.5">
            {DAY_LABELS.map((day) => {
              const isActive = activeDays.has(day.key);
              return (
                <div key={day.key} className="flex items-center gap-3 text-sm">
                  <span
                    className={`w-8 font-medium ${
                      isActive ? 'text-foreground' : 'text-muted-foreground/50'
                    }`}
                  >
                    {day.label}
                  </span>
                  {isActive ? (
                    <Badge
                      variant="secondary"
                      className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-normal"
                    >
                      {startTime} – {endTime}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground/40 text-xs">Unavailable</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep5 = () => (
    <div className="relative flex flex-col items-center text-center py-8 px-4">
      {completed && <ConfettiParticles />}

      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
        className="mb-8 relative"
      >
        <div className="absolute -inset-4 rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-400/20 blur-xl" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30">
          <PartyPopper className="h-12 w-12 text-white" />
        </div>
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-400"
      >
        You&apos;re All Set!
      </motion.h2>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-3 max-w-md text-muted-foreground"
      >
        Your Bookings account is ready. Here&apos;s a summary of what you set up:
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6 w-full max-w-sm space-y-3"
      >
        {/* Profile summary */}
        <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/30 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
            <User className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-left min-w-0">
            <p className="text-sm font-medium truncate">{profileName || 'New User'}</p>
            <p className="text-xs text-muted-foreground">
              {TIMEZONES.find((t) => t.value === profileTimezone)?.label || profileTimezone}
            </p>
          </div>
          <Check className="h-4 w-4 text-emerald-500 ml-auto shrink-0" />
        </div>

        {/* Event type summary */}
        <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/30 p-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${eventColor}15` }}
          >
            <Calendar className="h-4 w-4" style={{ color: eventColor }} />
          </div>
          <div className="text-left min-w-0">
            <p className="text-sm font-medium truncate">{eventName || 'Quick Chat'}</p>
            <p className="text-xs text-muted-foreground">{eventDuration} min meeting</p>
          </div>
          <Check className="h-4 w-4 text-emerald-500 ml-auto shrink-0" />
        </div>

        {/* Availability summary */}
        <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-muted/30 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-left min-w-0">
            <p className="text-sm font-medium">
              {activeDays.size} day{activeDays.size !== 1 ? 's' : ''} / week
            </p>
            <p className="text-xs text-muted-foreground">
              {startTime} – {endTime}
            </p>
          </div>
          <Check className="h-4 w-4 text-emerald-500 ml-auto shrink-0" />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-8 flex flex-col sm:flex-row gap-3"
      >
        <Button
          onClick={() => {
            setView('dashboard');
          }}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 px-6"
        >
          Go to Dashboard
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            const slug = profileName
              ? profileName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
              : 'quick-chat';
            navigateToBookingPage(slug);
          }}
          className="border-emerald-500/30 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30 dark:border-emerald-800/50 transition-all duration-200 px-6"
        >
          <Sparkles className="mr-2 h-4 w-4" />
          Preview My Booking Page
        </Button>
      </motion.div>
    </div>
  );

  // ── Step content map ─────────────────────────────────────────────────────
  const stepContent = [renderStep1, renderStep2, renderStep3, renderStep4, renderStep5];

  // ── Step indicators ───────────────────────────────────────────────────────
  const stepIndicators = Array.from({ length: totalSteps }, (_, i) => (
    <button
      key={i}
      onClick={() => i < currentStep && goToStep(i)}
      className={`relative h-2.5 rounded-full transition-all duration-500 ${
        i === currentStep
          ? 'w-8 bg-gradient-to-r from-emerald-500 to-teal-500 shadow-sm shadow-emerald-500/30'
          : i < currentStep
            ? 'w-2.5 bg-emerald-500 cursor-pointer hover:bg-emerald-400'
            : 'w-2.5 bg-muted-foreground/20'
      }`}
    >
      {i < currentStep && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute inset-0 rounded-full bg-emerald-500"
        />
      )}
    </button>
  ));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md"
    >
      <Card className="relative w-full max-w-2xl mx-4 border-border/50 bg-card/80 backdrop-blur-xl shadow-2xl overflow-hidden">
        {/* Gradient top accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />

        {/* Progress bar */}
        <div className="px-6 pt-6 pb-2">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-muted-foreground">
              Step {currentStep + 1} of {totalSteps}
            </span>
            {currentStep > 0 && currentStep < totalSteps - 1 && (
              <button
                onClick={skipStep}
                className="text-xs text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                Skip for now →
              </button>
            )}
          </div>
          <Progress
            value={progressValue}
            className="h-1.5 [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-emerald-500 [&>[data-slot=progress-indicator]]:to-teal-500"
          />
          <div className="flex items-center justify-center gap-2 mt-3">
            {stepIndicators}
          </div>
        </div>

        <Separator className="opacity-50" />

        {/* Step content with slide animation */}
        <div className="relative min-h-[380px] overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentStep}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 30,
              }}
            >
              {stepContent[currentStep]()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation buttons */}
        {currentStep > 0 && currentStep < totalSteps - 1 && (
          <>
            <Separator className="opacity-50" />
            <div className="flex items-center justify-between px-6 py-4">
              <Button
                variant="ghost"
                onClick={prevStep}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button
                onClick={currentStep === totalSteps - 2 ? completeOnboarding : nextStep}
                disabled={
                  currentStep === totalSteps - 2 &&
                  (updateProfileMutation.isPending ||
                    createEventMutation.isPending ||
                    updateAvailabilityMutation.isPending)
                }
                className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm shadow-emerald-500/20 hover:shadow-md hover:shadow-emerald-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
              >
                {currentStep === totalSteps - 2 ? (
                  <>
                    {updateProfileMutation.isPending ||
                    createEventMutation.isPending ||
                    updateAvailabilityMutation.isPending ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                        className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full"
                      />
                    ) : (
                      <>
                        Complete Setup
                        <Check className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </>
        )}

        {/* Back button on final step */}
        {currentStep === totalSteps - 1 && !completed && (
          <>
            <Separator className="opacity-50" />
            <div className="flex items-center justify-between px-6 py-4">
              <Button
                variant="ghost"
                onClick={prevStep}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </div>
          </>
        )}
      </Card>
    </motion.div>
  );
}
