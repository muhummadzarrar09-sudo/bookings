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
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
      {/* Header */}
      <div className="space-y-1">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold tracking-tight"
        >
          Settings
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="text-muted-foreground"
        >
          Manage your profile and account preferences.
        </motion.p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                  Your personal information and how others see you on Bookify.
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
                          bookify.com/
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

          {/* ── Save Button ──────────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-3"
          >
            <Button
              type="submit"
              disabled={saving}
              className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all duration-200"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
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
