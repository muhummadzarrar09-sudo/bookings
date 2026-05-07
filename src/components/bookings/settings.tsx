'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  User,
  Save,
  Loader2,
  Globe,
  Trash2,
  Camera,
  Link as LinkIcon,
  AlertTriangle,
  Calendar,
  Bell,
  Monitor,
  Clock,
  Sparkles,
  Check,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { getUser, updateUser } from '@/lib/api';
import type { User as UserType } from '@/lib/types';

// ── Timezone list ──────────────────────────────────────────────────────────────

const COMMON_TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'America/Toronto',
  'America/Vancouver',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Amsterdam',
  'Europe/Madrid',
  'Europe/Rome',
  'Europe/Moscow',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Pacific/Auckland',
  'UTC',
];

// ── Form schema ────────────────────────────────────────────────────────────────

const settingsSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  bio: z.string().max(500, 'Bio must be 500 characters or less').optional(),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .max(50, 'Slug must be 50 characters or less')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  timezone: z.string().min(1, 'Timezone is required'),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

// ── Props ──────────────────────────────────────────────────────────────────────

interface SettingsProps {
  userId: string;
}

// ── Component ──────────────────────────────────────────────────────────────────

export function Settings({ userId }: SettingsProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userData, setUserData] = useState<UserType | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Notification preferences state
  const [notifyNewBookings, setNotifyNewBookings] = useState(true);
  const [notifyCancellations, setNotifyCancellations] = useState(true);
  const [notifyReschedules, setNotifyReschedules] = useState(true);
  const [notifySmsReminders, setNotifySmsReminders] = useState(false);
  const [notifyDailyDigest, setNotifyDailyDigest] = useState(false);

  // Display preferences state
  const [timeFormat, setTimeFormat] = useState<'12h' | '24h'>('12h');
  const [defaultView, setDefaultView] = useState<'week' | 'month'>('week');

  // Connected calendars (mock)
  const [connectedCalendars] = useState([
    { id: 'google', name: 'Google Calendar', connected: true, email: 'alex@gmail.com', icon: '📅' },
    { id: 'outlook', name: 'Outlook Calendar', connected: true, email: 'alex@outlook.com', icon: '📧' },
    { id: 'apple', name: 'Apple Calendar', connected: false, email: null, icon: '🍎' },
  ]);

  // ── Form setup ─────────────────────────────────────────────────────────────

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: '',
      bio: '',
      slug: '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });

  const { reset } = form;

  // ── Load user data ─────────────────────────────────────────────────────────

  useEffect(() => {
    async function loadUser() {
      try {
        setLoading(true);
        const user = await getUser(userId);
        setUserData(user);
        reset({
          name: user.name || '',
          bio: user.bio || '',
          slug: user.slug || '',
          timezone: user.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      } catch {
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [userId, reset]);

  // ── Save handler ───────────────────────────────────────────────────────────

  const onSubmit = async (data: SettingsFormValues) => {
    try {
      setSaving(true);
      const updated = await updateUser(userId, {
        name: data.name,
        bio: data.bio || null,
        slug: data.slug,
        timezone: data.timezone,
      });
      setUserData(updated);
      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete account handler ─────────────────────────────────────────────────

  const handleDeleteAccount = async () => {
    try {
      toast.success('Account deletion requested (demo only)');
      setDeleteConfirmOpen(false);
    } catch {
      toast.error('Failed to delete account');
    }
  };

  // ── User initial ───────────────────────────────────────────────────────────

  const userInitial = userData?.name?.charAt(0)?.toUpperCase() || 'U';

  // ── Slug preview ───────────────────────────────────────────────────────────

  const watchedSlug = form.watch('slug');

  // ── Loading skeleton ───────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-36 animate-pulse rounded-lg bg-muted" />
          <div className="h-4 w-64 animate-pulse rounded-lg bg-muted" />
        </div>
        <Card className="animate-pulse">
          <CardContent className="p-6 space-y-6">
            <div className="h-20 w-20 rounded-full bg-muted" />
            <div className="h-10 w-full rounded bg-muted" />
            <div className="h-24 w-full rounded bg-muted" />
            <div className="h-10 w-full rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Sticky Save Action Bar */}
      <div className="sticky top-0 z-30 -mx-4 md:-mx-6 lg:-mx-8 px-4 md:px-6 lg:px-8 py-3 bg-background/80 backdrop-blur-md border-b border-border/50 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Settings</h1>
          <p className="text-xs text-muted-foreground">Manage your profile and preferences</p>
        </div>
        <div className="flex items-center gap-2">
          {form.formState.isDirty && (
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
            type="submit"
            form="settings-form"
            disabled={saving || !form.formState.isDirty}
            className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-95 btn-flash transition-all duration-200 h-9"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form id="settings-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* ── Profile Section ─────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="relative overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-teal-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <User className="size-5 text-emerald-600 dark:text-emerald-400" />
                  Profile
                </CardTitle>
                <CardDescription>
                  Your personal information and how others see you on Bookings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  <Avatar className="size-20 border-2 border-emerald-200 dark:border-emerald-800/50 shadow-sm shadow-emerald-100 dark:shadow-emerald-900/30">
                    <AvatarImage src={userData?.avatarUrl || undefined} alt={userData?.name} />
                    <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 text-2xl font-bold">
                      {userInitial}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    onClick={() => toast.info('Avatar upload coming soon!')}
                  >
                    <Camera className="size-4" />
                    Change Photo
                  </Button>
                </div>

                <Separator />

                {/* Display Name */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your display name" {...field} className="transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800" />
                      </FormControl>
                      <FormDescription>
                        This is how your name appears to others.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Bio */}
                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bio</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Tell people a little about yourself..."
                          className="min-h-[80px] resize-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        {field.value?.length || 0}/500 characters
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Slug / URL */}
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your URL</FormLabel>
                      <div className="flex items-center gap-0">
                        <div className="flex items-center gap-1.5 rounded-l-md border border-r-0 bg-muted px-3 py-2 text-sm text-muted-foreground">
                          <LinkIcon className="size-3.5" />
                          bookings.com/
                        </div>
                        <FormControl>
                          <Input
                            className="rounded-l-none font-mono transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800"
                            placeholder="your-slug"
                            {...field}
                          />
                        </FormControl>
                      </div>
                      <FormDescription>
                        This is your personalized booking link.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Timezone Section ─────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="relative overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-teal-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Globe className="size-5 text-emerald-600 dark:text-emerald-400" />
                  Timezone
                </CardTitle>
                <CardDescription>
                  Set your timezone so bookings appear at the correct time.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="timezone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Timezone</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600">
                            <SelectValue placeholder="Select timezone" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="max-h-64">
                          {COMMON_TIMEZONES.map((tz) => (
                            <SelectItem key={tz} value={tz} className="font-mono text-xs">
                              {tz}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        All booking times will be shown in this timezone.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Connected Calendars Section ──────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <Card className="relative overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-teal-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calendar className="size-5 text-emerald-600 dark:text-emerald-400" />
                  Connected Calendars
                </CardTitle>
                <CardDescription>
                  Manage your calendar integrations to sync bookings automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {connectedCalendars.map((cal) => (
                  <div
                    key={cal.id}
                    className="flex items-center justify-between rounded-xl border border-border/50 p-4 transition-all duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{cal.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-foreground">{cal.name}</p>
                        {cal.connected && cal.email ? (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Check className="size-3 text-emerald-500" />
                            {cal.email}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">Not connected</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {cal.connected ? (
                        <>
                          <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                            Connected
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-muted-foreground hover:text-destructive"
                            onClick={() => toast.info(`Disconnect ${cal.name} (demo only)`)}
                          >
                            Disconnect
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-950/30"
                          onClick={() => toast.info(`Connect ${cal.name} (demo only)`)}
                        >
                          <ExternalLink className="size-3" />
                          Connect
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 text-xs gap-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-950/30"
                  onClick={() => toast.info('Add calendar integration (demo only)')}
                >
                  <Plus className="size-3.5" />
                  Add Calendar
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Notification Preferences Section ────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <Card className="relative overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-teal-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Bell className="size-5 text-emerald-600 dark:text-emerald-400" />
                  Notification Preferences
                </CardTitle>
                <CardDescription>
                  Choose how and when you want to be notified.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Email notifications for new bookings */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 p-4 transition-colors duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">New bookings</p>
                    <p className="text-xs text-muted-foreground">Get notified when someone books an event</p>
                  </div>
                  <Switch
                    checked={notifyNewBookings}
                    onCheckedChange={setNotifyNewBookings}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>

                {/* Email notifications for cancellations */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 p-4 transition-colors duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">Cancellations</p>
                    <p className="text-xs text-muted-foreground">Get notified when a booking is cancelled</p>
                  </div>
                  <Switch
                    checked={notifyCancellations}
                    onCheckedChange={setNotifyCancellations}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>

                {/* Email notifications for reschedules */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 p-4 transition-colors duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">Reschedules</p>
                    <p className="text-xs text-muted-foreground">Get notified when a booking is rescheduled</p>
                  </div>
                  <Switch
                    checked={notifyReschedules}
                    onCheckedChange={setNotifyReschedules}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>

                {/* SMS reminders (PRO) */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 p-4 transition-colors duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">SMS reminders</p>
                      <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold px-1.5 py-0 border-0">
                        <Sparkles className="size-2.5 mr-0.5" />
                        PRO
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">Send SMS reminders to invitees before events</p>
                  </div>
                  <Switch
                    checked={notifySmsReminders}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        toast.info('SMS reminders are available on the PRO plan');
                      }
                      setNotifySmsReminders(checked);
                    }}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>

                {/* Daily digest email */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 p-4 transition-colors duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">Daily digest email</p>
                    <p className="text-xs text-muted-foreground">Receive a daily summary of your upcoming bookings</p>
                  </div>
                  <Switch
                    checked={notifyDailyDigest}
                    onCheckedChange={setNotifyDailyDigest}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Display Preferences Section ─────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26 }}
          >
            <Card className="relative overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-emerald-400 to-teal-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Monitor className="size-5 text-emerald-600 dark:text-emerald-400" />
                  Display Preferences
                </CardTitle>
                <CardDescription>
                  Customize how your calendar and time are displayed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Time format toggle */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-sm font-medium">
                    <Clock className="size-4 text-muted-foreground" />
                    Time Format
                  </Label>
                  <div className="flex rounded-lg border border-border/50 overflow-hidden w-fit">
                    <button
                      type="button"
                      onClick={() => setTimeFormat('12h')}
                      className={`px-4 py-2 text-sm font-medium transition-all duration-200 ${
                        timeFormat === '12h'
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      12h
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimeFormat('24h')}
                      className={`px-4 py-2 text-sm font-medium transition-all duration-200 border-l border-border/50 ${
                        timeFormat === '24h'
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      24h
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {timeFormat === '12h' ? 'Showing times like 2:00 PM' : 'Showing times like 14:00'}
                  </p>
                </div>

                {/* Default view selector */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-sm font-medium">
                    <Calendar className="size-4 text-muted-foreground" />
                    Default Calendar View
                  </Label>
                  <div className="flex rounded-lg border border-border/50 overflow-hidden w-fit">
                    <button
                      type="button"
                      onClick={() => setDefaultView('week')}
                      className={`px-4 py-2 text-sm font-medium transition-all duration-200 ${
                        defaultView === 'week'
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setDefaultView('month')}
                      className={`px-4 py-2 text-sm font-medium transition-all duration-200 border-l border-border/50 ${
                        defaultView === 'month'
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      Month
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {defaultView === 'week' ? 'Calendar opens in week view' : 'Calendar opens in month view'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Danger Zone ──────────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <Card className="border-red-200 dark:border-red-900/50 relative overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-red-500 to-rose-600" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg text-red-600 dark:text-red-400">
                  <AlertTriangle className="size-5" />
                  Danger Zone
                </CardTitle>
                <CardDescription>
                  Irreversible and destructive actions. Proceed with caution.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Delete Account</p>
                    <p className="text-xs text-muted-foreground">
                      Permanently delete your account and all associated data. This action cannot be undone.
                    </p>
                  </div>
                  <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="gap-2 shrink-0">
                        <Trash2 className="size-4" />
                        Delete Account
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete your account,
                          all event types, bookings, and remove your data from our servers.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleDeleteAccount}
                          className="bg-red-600 hover:bg-red-700 text-white"
                        >
                          Yes, delete my account
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </form>
      </Form>
    </div>
  );
}
