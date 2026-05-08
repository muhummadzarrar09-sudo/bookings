'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  Files,
  Clock,
  MapPin,
  Link2,
  GripVertical,
  CalendarPlus,
  Eye,
  Users,
  ArrowUpDown,
  Filter,
  LayoutGrid,
  LayoutList,
  Home,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAppStore } from '@/lib/store';
import {
  getEventTypes,
  updateEventType,
  deleteEventType,
  createEventType,
  getBookings,
  reorderEventTypes,
} from '@/lib/api';
import type { EventType } from '@/lib/types';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// ── Helpers ────────────────────────────────────────────────────────────────────

const LOCATION_LABELS: Record<string, string> = {
  'in-person': 'In-person meeting',
  phone: 'Phone call',
  'google-meet': 'Google Meet',
  zoom: 'Zoom',
  'microsoft-teams': 'Microsoft Teams',
  custom: 'Custom',
};

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
}

function slugToUrl(slug: string): string {
  return `bookings.com/alex-johnson/${slug}`;
}

// ── Skeleton Loader ────────────────────────────────────────────────────────────

function EventTypesListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <div className="flex items-stretch">
            <div className="w-1.5 shrink-0 skeleton-shimmer rounded-l-xl" />
            <div className="flex-1 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-6 w-48 rounded skeleton-shimmer" />
                <div className="h-5 w-10 rounded skeleton-shimmer" />
              </div>
              <div className="h-4 w-32 rounded skeleton-shimmer" />
              <div className="h-4 w-64 rounded skeleton-shimmer" />
              <div className="h-4 w-52 rounded skeleton-shimmer" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────

function EmptyState({ onCreate }: { onCreate: () => void }) {
  const steps = [
    { num: 1, title: 'Create an event type', desc: 'Define your meeting details' },
    { num: 2, title: 'Set availability', desc: 'Choose when you\'re free' },
    { num: 3, title: 'Share your link', desc: 'Let others book time with you' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative flex flex-col items-center justify-center py-16 sm:py-24 text-center overflow-hidden rounded-2xl"
    >
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-violet-50/30 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-violet-950/10" />
      <div className="absolute inset-0 noise-overlay" />
      {/* Decorative floating orbs */}
      <div className="absolute top-8 left-1/4 size-10 rounded-full bg-emerald-200/40 dark:bg-emerald-800/20 blur-sm animate-float" />
      <div className="absolute bottom-10 right-1/4 size-8 rounded-full bg-teal-200/40 dark:bg-teal-800/20 blur-sm animate-float" style={{ animationDelay: '1s' }} />
      <div className="absolute top-1/2 right-6 size-5 rounded-full bg-violet-200/30 dark:bg-violet-800/15 blur-sm animate-float" style={{ animationDelay: '2s' }} />

      <div className="relative z-10 max-w-lg mx-auto">
        <div className="mx-auto mb-6 flex size-24 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/40 shadow-xl shadow-emerald-200/30 dark:shadow-emerald-900/30 animate-float">
          <CalendarPlus className="size-12 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">
          Create your first event type
        </h3>
        <p className="text-muted-foreground max-w-md mb-8 leading-relaxed">
          Event types let you define different meetings you offer. Set the
          duration, location, and availability for each one.
        </p>

        {/* Step-by-step guide */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3 sm:gap-4 mb-8">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.3 }}
              className="flex sm:flex-col items-center sm:items-center gap-3 sm:gap-2 bg-white/60 dark:bg-card/60 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-emerald-100 dark:border-emerald-900/40 flex-1"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white text-sm font-bold shadow-md">
                {step.num}
              </div>
              <div className="text-left sm:text-center">
                <p className="text-sm font-semibold text-foreground">{step.title}</p>
                <p className="text-xs text-muted-foreground">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Visual preview card mockup */}
        <div className="mb-8 mx-auto max-w-xs">
          <div className="rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700 p-4 bg-white/40 dark:bg-card/40 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="size-3 rounded-full bg-emerald-500" />
              <div className="h-4 w-32 rounded bg-emerald-200/60 dark:bg-emerald-800/40" />
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="size-3" />
              <div className="h-3 w-16 rounded bg-emerald-100/60 dark:bg-emerald-900/30" />
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="size-3" />
              <div className="h-3 w-24 rounded bg-emerald-100/60 dark:bg-emerald-900/30" />
            </div>
          </div>
        </div>

        <Button
          onClick={onCreate}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-200/40 dark:shadow-emerald-900/30 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Event Type
        </Button>
      </div>
    </motion.div>
  );
}

// ── Grid Card Component ─────────────────────────────────────────────────────

function EventTypeGridCard({
  eventType,
  onEdit,
  onDelete,
  onToggle,
  onDuplicate,
  onView,
  bookingCount,
  index,
}: {
  eventType: EventType;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
  onDuplicate: (eventType: EventType) => void;
  onView: (slug: string) => void;
  bookingCount: number;
  index: number;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.25, delay: index * 0.04 }}
      >
        <Card className="group overflow-hidden hover:shadow-xl hover:shadow-emerald-500/5 dark:hover:shadow-emerald-500/10 border hover:border-emerald-200/50 dark:hover:border-emerald-700/50 card-glow transition-all duration-300 hover:-translate-y-0.5">
          {/* Top color bar */}
          <div
            className="h-1.5 w-full transition-all duration-200 group-hover:h-2"
            style={{ background: `linear-gradient(to right, ${eventType.color}, ${eventType.color}80)` }}
          />
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold truncate">{eventType.title}</h3>
                {!eventType.active && (
                  <Badge variant="secondary" className="text-[10px] mt-1 bg-muted text-muted-foreground dark:bg-slate-800 dark:text-slate-400">
                    Inactive
                  </Badge>
                )}
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="size-7 shrink-0 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200">
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => onView(eventType.slug)}>
                    <Eye className="mr-2 h-4 w-4" />
                    View Booking Page
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEdit(eventType.id)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDuplicate(eventType)}>
                    <Files className="mr-2 h-4 w-4" />
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
              <span className="flex items-center gap-1">
                <Clock className="size-3" />
                {formatDuration(eventType.duration)}
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3" />
                {bookingCount}
              </span>
            </div>

            {eventType.description && (
              <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                {eventType.description}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-border/50">
              <button
                onClick={() => onView(eventType.slug)}
                className="text-[11px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors flex items-center gap-1"
              >
                <Link2 className="size-3" />
                View page
              </button>
              <Switch
                checked={eventType.active}
                onCheckedChange={(checked) => onToggle(eventType.id, checked)}
                className="data-[state=checked]:bg-emerald-500 scale-75 origin-right"
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete event type?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{eventType.title}&rdquo; and
              all associated booking data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                onDelete(eventType.id);
                setDeleteOpen(false);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── Event Type Card (List View) ────────────────────────────────────────────

function EventTypeCard({
  eventType,
  onEdit,
  onDelete,
  onToggle,
  onDuplicate,
  onBook,
  onView,
  bookingCount,
  viewMode,
  index,
  isDragging,
  isDragOverTop,
  isDragOverBottom,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDragEnd,
  onDrop,
  dragHandleRef,
}: {
  eventType: EventType;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
  onDuplicate: (eventType: EventType) => void;
  onBook: (slug: string) => void;
  onView: (slug: string) => void;
  bookingCount: number;
  viewMode: 'card' | 'list';
  index: number;
  isDragging: boolean;
  isDragOverTop: boolean;
  isDragOverBottom: boolean;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDragEnter: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  dragHandleRef: (el: HTMLDivElement | null) => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const bookingUrl = slugToUrl(eventType.slug);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://${bookingUrl}`);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Failed to copy link');
    }
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.25 }}
        draggable
        onDragStart={(e) => onDragStart(e, index)}
        onDragOver={(e) => onDragOver(e, index)}
        onDragEnter={(e) => onDragEnter(e, index)}
        onDragLeave={onDragLeave}
        onDragEnd={onDragEnd}
        onDrop={(e) => onDrop(e, index)}
      >
        {/* Top insertion indicator */}
        {isDragOverTop && (
          <div className="h-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full mb-1 transition-all duration-200" />
        )}
        <Card
          className={`overflow-hidden group transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 dark:hover:shadow-emerald-500/10 border hover:border-emerald-200/50 dark:hover:border-emerald-700/50 card-glow ${
            isDragging
              ? 'opacity-50 border-emerald-400 dark:border-emerald-500 shadow-lg shadow-emerald-200/30 dark:shadow-emerald-800/30 scale-[0.98]'
              : 'border-transparent'
          }`}
        >
          <div className="flex items-stretch">
            {/* Gradient color indicator with pulse */}
            <div
              className="w-1.5 shrink-0 rounded-l-xl transition-all duration-200 group-hover:w-2 group-hover:shadow-[0_0_8px] color-bar-pulse"
              style={{
                background: `linear-gradient(to bottom, ${eventType.color}, ${eventType.color}90, ${eventType.color}40)`,
                boxShadow: undefined,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = `0 0 12px ${eventType.color}40`; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
            />

            <div className="flex-1">
              <CardHeader className="pb-0 p-3 sm:p-5">
                <div className="flex items-start justify-between gap-2 sm:gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      ref={dragHandleRef}
                      className="mt-1 cursor-grab active:cursor-grabbing text-muted-foreground/20 hover:text-muted-foreground/60 dark:text-muted-foreground/30 dark:hover:text-muted-foreground/60 transition-all duration-200 hidden sm:flex items-center justify-center hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 rounded"
                      aria-label={`Drag to reorder ${eventType.title}`}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                        }
                      }}
                    >
                      <GripVertical className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="leading-tight text-sm sm:text-base">
                          {eventType.title}
                        </CardTitle>
                        {eventType.secret && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          >
                            Secret
                          </Badge>
                        )}
                        {!eventType.active && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-muted text-muted-foreground dark:bg-slate-800 dark:text-slate-400"
                          >
                            Inactive
                          </Badge>
                        )}
                        {/* Booking count badge */}
                        <Badge
                          variant="secondary"
                          className="text-xs bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 gap-1"
                        >
                          <Users className="size-3" />
                          {bookingCount} {bookingCount === 1 ? 'booking' : 'bookings'}
                        </Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(eventType.duration)}
                        </span>
                        {eventType.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {LOCATION_LABELS[eventType.location] ?? eventType.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {/* View button */}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hidden sm:flex h-8 w-8 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-110 active:scale-95"
                            onClick={() => onView(eventType.slug)}
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">View booking page</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>View booking page</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div>
                            <Switch
                              checked={eventType.active}
                              onCheckedChange={(checked) =>
                                onToggle(eventType.id, checked)
                              }
                              className="data-[state=checked]:bg-emerald-500 transition-all duration-300 data-[state=checked]:shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                            />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {eventType.active ? 'Deactivate' : 'Activate'}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="hidden sm:flex h-8 w-8 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all duration-200 hover:scale-110 active:scale-95"
                      onClick={() => onEdit(eventType.id)}
                    >
                      <Pencil className="h-4 w-4" />
                      <span className="sr-only">Edit</span>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-110 active:scale-95"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">More options</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => onView(eventType.slug)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Booking Page
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(eventType.id)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDuplicate(eventType)}
                        >
                          <Files className="mr-2 h-4 w-4" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteOpen(true)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-2 pb-3 sm:pb-4 px-3 sm:px-5">
                {eventType.description && (
                  <p className="text-sm sm:text-[15px] leading-relaxed text-muted-foreground line-clamp-2 mb-3">
                    {eventType.description}
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => onBook(eventType.slug)}
                    className="inline-flex items-center gap-1.5 text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors group/link"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[240px]">{bookingUrl}</span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground"
                    onClick={handleCopyLink}
                  >
                    <Copy className="h-3 w-3" />
                    <span className="sr-only">Copy link</span>
                  </Button>
                </div>
              </CardContent>
            </div>
          </div>
        </Card>
        {/* Bottom insertion indicator */}
        {isDragOverBottom && (
          <div className="h-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full mt-1 transition-all duration-200" />
        )}
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete event type?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{eventType.title}&rdquo; and
              all associated booking data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                onDelete(eventType.id);
                setDeleteOpen(false);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function EventTypesList() {
  const queryClient = useQueryClient();
  const { navigateToEventType, navigateToBookingPage, userId } = useAppStore();

  // Sort and filter state
  const [sortBy, setSortBy] = useState<string>('custom');
  const [filterBy, setFilterBy] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');

  // Drag-and-drop state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragOverPosition, setDragOverPosition] = useState<'top' | 'bottom' | null>(null);
  const [localOrder, setLocalOrder] = useState<EventType[] | null>(null);

  // Fetch event types
  const {
    data: eventTypes = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['event-types', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  // Fetch bookings for counting
  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', userId],
    queryFn: () => getBookings({ hostId: userId! }),
    enabled: !!userId,
  });

  // Compute booking counts per event type
  const bookingCounts = new Map<string, number>();
  for (const booking of bookings) {
    const count = bookingCounts.get(booking.eventTypeId) ?? 0;
    bookingCounts.set(booking.eventTypeId, count + 1);
  }

  // Toggle active mutation
  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      updateEventType(id, { active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type updated');
    },
    onError: () => {
      toast.error('Failed to update event type');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!userId) { throw new Error('Not authenticated') } // SEC: ISSUE-5
      return deleteEventType(id, userId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type deleted');
    },
    onError: () => {
      toast.error('Failed to delete event type');
    },
  });

  // Duplicate mutation
  const duplicateMutation = useMutation({
    mutationFn: (data: Partial<EventType> & { userId: string }) =>
      createEventType(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type duplicated');
    },
    onError: () => {
      toast.error('Failed to duplicate event type');
    },
  });

  // Reorder mutation
  const reorderMutation = useMutation({
    mutationFn: (orders: Record<string, number>) => reorderEventTypes(orders),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      setLocalOrder(null);
      toast.success('Event types reordered');
    },
    onError: () => {
      setLocalOrder(null);
      toast.error('Failed to reorder event types');
    },
  });

  const handleToggle = (id: string, active: boolean) => {
    toggleMutation.mutate({ id, active });
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleDuplicate = (eventType: EventType) => {
    if (!userId) { // FIXED: V6-M13 — Guard against null userId before duplicate
      toast.error('You must be logged in to duplicate an event type');
      return;
    }
    duplicateMutation.mutate({
      userId,
      title: `${eventType.title} (Copy)`,
      slug: `${eventType.slug}-copy`,
      description: eventType.description,
      duration: eventType.duration,
      color: eventType.color,
      location: eventType.location,
      locationUrl: eventType.locationUrl,
      minNotice: eventType.minNotice,
      maxBookings: eventType.maxBookings,
      secret: eventType.secret,
      active: true,
    });
  };

  // Apply filter
  const filteredEventTypes = eventTypes.filter((et) => {
    if (filterBy === 'active') return et.active;
    if (filterBy === 'inactive') return !et.active;
    return true; // 'all'
  });

  // Apply sort (use local order if dragging, otherwise sort by criteria)
  const sortedEventTypes = localOrder
    ? localOrder
    : [...filteredEventTypes].sort((a, b) => {
        switch (sortBy) {
          case 'duration':
            return a.duration - b.duration;
          case 'name':
            return a.title.localeCompare(b.title);
          case 'bookings':
            return (bookingCounts.get(b.id) ?? 0) - (bookingCounts.get(a.id) ?? 0);
          case 'custom':
          default:
            return a.position - b.position;
        }
      });

  // ── Drag-and-drop handlers ──────────────────────────────────────────────

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    // Only allow drag from the drag handle
    const target = e.target as HTMLElement;
    const handle = target.closest('[data-drag-handle]');
    if (!handle) {
      e.preventDefault();
      return;
    }
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIndex === null || dragIndex === index) return;

    // Determine top/bottom position based on mouse position within element
    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position = e.clientY < midY ? 'top' : 'bottom';

    setDragOverIndex(index);
    setDragOverPosition(position);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position = e.clientY < midY ? 'top' : 'bottom';
    setDragOverIndex(index);
    setDragOverPosition(position);
  };

  const handleDragLeave = () => {
    // Don't clear if entering a child element
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
    setDragOverPosition(null);
    setLocalOrder(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === dropIndex) {
      handleDragEnd();
      return;
    }

    // Determine the target insertion index based on top/bottom position
    let targetIndex = dropIndex;
    if (dragOverPosition === 'bottom') {
      targetIndex = dropIndex + (dragIndex < dropIndex ? 0 : 1);
    } else {
      targetIndex = dropIndex - (dragIndex > dropIndex ? 0 : 1);
    }

    // Reorder locally
    const newOrder = [...sortedEventTypes];
    const [movedItem] = newOrder.splice(dragIndex, 1);
    newOrder.splice(targetIndex, 0, movedItem);
    setLocalOrder(newOrder);

    // Build the orders map for the API
    const orders: Record<string, number> = {};
    newOrder.forEach((et, i) => {
      orders[et.id] = i;
    });

    // Reset drag state
    setDragIndex(null);
    setDragOverIndex(null);
    setDragOverPosition(null);

    // Send reorder to API
    reorderMutation.mutate(orders);
  };

  const dragHandleRef = (_el: HTMLDivElement | null) => {
    // Mark the handle element so we can identify it during drag start
    if (_el) {
      _el.setAttribute('data-drag-handle', 'true');
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-0">
      {/* Breadcrumb */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Home className="size-3.5" />
        <ChevronRight className="size-3" />
        <span className="breadcrumb-item">Dashboard</span>
        <ChevronRight className="size-3" />
        <span className="breadcrumb-active">Event Types</span>
      </motion.div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Event Types</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Create events to share for people to book on your calendar.
          </p>
        </div>
        <Button
          onClick={() => navigateToEventType(null)}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm shadow-emerald-200/40 dark:shadow-emerald-900/30 hover:shadow-lg hover:scale-[1.01] active:scale-95 btn-flash transition-all duration-200"
        >
          <Plus className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">New Event Type</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      {/* Sort, Filter & View Toggle Bar */}
      <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6 flex-wrap">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ArrowUpDown className="size-3.5 sm:size-4 text-muted-foreground" />
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[160px] h-8 text-xs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="custom">Custom order</SelectItem>
              <SelectItem value="duration">Duration</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="bookings">Bookings count</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="size-3.5 sm:size-4 text-muted-foreground" />
          <Select value={filterBy} onValueChange={setFilterBy}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {/* Card / List View Toggle */}
        <div className="flex items-center rounded-lg border border-border bg-muted/50 p-0.5 ml-auto">
          <Button
            variant={viewMode === 'card' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('card')}
            className={`h-7 text-xs gap-1.5 px-2.5 ${viewMode === 'card' ? 'bg-emerald-500 text-white hover:bg-emerald-600' : ''}`}
          >
            <LayoutGrid className="size-3.5" />
            Grid
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={`h-7 text-xs gap-1.5 px-2.5 ${viewMode === 'list' ? 'bg-emerald-500 text-white hover:bg-emerald-600' : ''}`}
          >
            <LayoutList className="size-3.5" />
            List
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <EventTypesListSkeleton />
      ) : isError ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <p className="text-destructive font-medium">
            Failed to load event types
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Please try again later.
          </p>
        </motion.div>
      ) : sortedEventTypes.length === 0 ? (
        <EmptyState onCreate={() => navigateToEventType(null)} />
      ) : viewMode === 'card' ? (
        /* Grid View */
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {sortedEventTypes.map((eventType, index) => (
            <EventTypeGridCard
              key={eventType.id}
              eventType={eventType}
              onEdit={(id) => navigateToEventType(id)}
              onDelete={handleDelete}
              onToggle={handleToggle}
              onDuplicate={handleDuplicate}
              onView={(slug) => navigateToBookingPage(slug)}
              bookingCount={bookingCounts.get(eventType.id) ?? 0}
              index={index}
            />
          ))}
        </div>
      ) : (
        /* List View */
        <AnimatePresence mode="popLayout">
          <div className="space-y-4">
            {sortedEventTypes.map((eventType, index) => (
              <EventTypeCard
                key={eventType.id}
                eventType={eventType}
                onEdit={(id) => navigateToEventType(id)}
                onDelete={handleDelete}
                onToggle={handleToggle}
                onDuplicate={handleDuplicate}
                onBook={(slug) => navigateToBookingPage(slug)}
                onView={(slug) => navigateToBookingPage(slug)}
                bookingCount={bookingCounts.get(eventType.id) ?? 0}
                viewMode={viewMode}
                index={index}
                isDragging={dragIndex === index}
                isDragOverTop={dragOverIndex === index && dragOverPosition === 'top' && dragIndex !== null}
                isDragOverBottom={dragOverIndex === index && dragOverPosition === 'bottom' && dragIndex !== null}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragEnd={handleDragEnd}
                onDrop={handleDrop}
                dragHandleRef={dragHandleRef}
              />
            ))}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
