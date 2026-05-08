'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Trash2,
  GripVertical,
  Loader2,
  Check,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAppStore } from '@/lib/store';
import {
  getEventType,
  createEventType,
  updateEventType,
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from '@/lib/api';
import type { EventType, BookingQuestion } from '@/lib/types';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';

// ── Constants ──────────────────────────────────────────────────────────────────

const COLOR_THEMES = [
  { name: 'Ocean', color: '#0EA5E9', location: 'zoom' },
  { name: 'Forest', color: '#10B981', location: 'in-person' },
  { name: 'Sunset', color: '#F59E0B', location: 'google-meet' },
  { name: 'Berry', color: '#8B5CF6', location: 'zoom' },
  { name: 'Coral', color: '#EF4444', location: 'phone' },
  { name: 'Lavender', color: '#A855F7', location: 'microsoft-teams' },
  { name: 'Mint', color: '#14B8A6', location: 'in-person' },
  { name: 'Peach', color: '#F97316', location: 'google-meet' },
] as const;

const PRESET_COLORS = COLOR_THEMES.map((t) => t.color);

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];

const LOCATION_OPTIONS = [
  { value: 'in-person', label: 'In-person meeting' },
  { value: 'phone', label: 'Phone call' },
  { value: 'google-meet', label: 'Google Meet' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'microsoft-teams', label: 'Microsoft Teams' },
  { value: 'custom', label: 'Custom link' },
];

const LOCATIONS_NEEDING_URL = ['google-meet', 'zoom', 'microsoft-teams', 'custom'];
const LOCATIONS_NEEDING_PHONE = ['phone'];
const LOCATIONS_NEEDING_INPUT = [...LOCATIONS_NEEDING_URL, ...LOCATIONS_NEEDING_PHONE];

const MIN_NOTICE_OPTIONS = [
  { value: 0, label: 'No minimum' },
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2 hours' },
  { value: 240, label: '4 hours' },
  { value: 480, label: '8 hours' },
  { value: 720, label: '12 hours' },
  { value: 1440, label: '1 day' },
  { value: 2880, label: '2 days' },
  { value: 10080, label: '7 days' },
];

const QUESTION_TYPES = [
  { value: 'text', label: 'Text (one line)' },
  { value: 'textarea', label: 'Text (multi-line)' },
  { value: 'select', label: 'Dropdown' },
  { value: 'phone', label: 'Phone number' },
];

// ── Schema ─────────────────────────────────────────────────────────────────────

const questionSchema = z.object({
  id: z.string().optional(), // existing question id
  label: z.string().min(1, 'Question label is required'),
  type: z.enum(['text', 'textarea', 'select', 'phone']),
  required: z.boolean(),
  options: z.string().optional(), // comma-separated for select type
});

const eventTypeSchema = z
  .object({
    title: z.string().min(1, 'Event title is required').max(100, 'Title is too long'),
    duration: z.coerce.number().min(1, 'Duration is required'),
    description: z.string().optional(),
    location: z.string().optional(),
    locationUrl: z.string().optional(),
    color: z.string().min(1, 'Color is required'),
    slug: z
      .string()
      .min(1, 'Slug is required')
      .max(80, 'Slug is too long')
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Slug must be lowercase letters, numbers, and hyphens only'
      ),
    secret: z.boolean(),
    minNotice: z.coerce.number().min(0, 'Minimum notice must be 0 or greater'),
    bufferBefore: z.coerce.number().min(0, 'Buffer before must be 0 or greater').max(120, 'Buffer before cannot exceed 120 minutes'),
    bufferAfter: z.coerce.number().min(0, 'Buffer after must be 0 or greater').max(120, 'Buffer after cannot exceed 120 minutes'),
    questions: z.array(questionSchema).optional(),
  })
  .refine(
    (data) => {
      if (LOCATIONS_NEEDING_INPUT.includes(data.location ?? '') && !data.locationUrl) {
        return false;
      }
      return true;
    },
    {
      message: 'Location details are required for this location type',
      path: ['locationUrl'],
    }
  );

type EventTypeFormValues = z.infer<typeof eventTypeSchema>;

// ── Slug generator ─────────────────────────────────────────────────────────────

function titleToSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ── Color Picker ───────────────────────────────────────────────────────────────

function ColorPicker({
  value,
  onChange,
  onThemeSelect,
}: {
  value: string;
  onChange: (color: string) => void;
  onThemeSelect?: (theme: typeof COLOR_THEMES[number]) => void;
}) {
  const [customColor, setCustomColor] = useState(value);
  const [showCustom, setShowCustom] = useState(false);

  return (
    <div className="space-y-3">
      {/* Preset color themes */}
      <div className="flex flex-wrap gap-3">
        {COLOR_THEMES.map((theme) => (
          <button
            key={theme.color}
            type="button"
            onClick={() => {
              onChange(theme.color);
              onThemeSelect?.(theme);
            }}
            title={theme.name}
            className="group relative flex flex-col items-center gap-1.5"
          >
            <div
              className="relative size-9 rounded-full border-2 transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 shadow-sm"
              style={{
                backgroundColor: theme.color,
                borderColor: value === theme.color ? theme.color : 'transparent',
              }}
            >
              {value === theme.color && (
                <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow-sm" />
              )}
            </div>
            <span className="text-[10px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              {theme.name}
            </span>
          </button>
        ))}
      </div>

      {/* Custom color option */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowCustom(!showCustom)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <div className="size-4 rounded-full border border-dashed border-muted-foreground/50 flex items-center justify-center">
            <Plus className="size-2.5" />
          </div>
          Custom color
        </button>
      </div>

      <AnimatePresence>
        {showCustom && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value);
                  onChange(e.target.value);
                }}
                className="size-9 rounded-md cursor-pointer border-0 p-0"
              />
              <span className="text-xs text-muted-foreground font-mono">{customColor}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Question Card ──────────────────────────────────────────────────────────────

function QuestionCard({
  question,
  index,
  onRemove,
  onUpdate,
}: {
  question: NonNullable<EventTypeFormValues['questions']>[number];
  index: number;
  onRemove: () => void;
  onUpdate: (field: string, value: unknown) => void;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="border-dashed">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="mt-2.5 cursor-grab text-muted-foreground/50 hover:text-muted-foreground transition-colors">
              <GripVertical className="h-5 w-5" />
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Question Label
                  </Label>
                  <Input
                    value={question.label}
                    onChange={(e) => onUpdate('label', e.target.value)}
                    placeholder="e.g., What would you like to discuss?"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Answer Type
                  </Label>
                  <Select
                    value={question.type}
                    onValueChange={(val) => onUpdate('type', val)}
                  >
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUESTION_TYPES.map((qt) => (
                        <SelectItem key={qt.value} value={qt.value}>
                          {qt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {question.type === 'select' && (
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Options (comma-separated)
                  </Label>
                  <Input
                    value={question.options ?? ''}
                    onChange={(e) => onUpdate('options', e.target.value)}
                    placeholder="e.g., Option 1, Option 2, Option 3"
                    className="h-9"
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={question.required}
                    onCheckedChange={(checked) =>
                      onUpdate('required', checked)
                    }
                    className="data-[state=checked]:bg-emerald-500"
                  />
                  <Label className="text-xs text-muted-foreground">
                    Required
                  </Label>
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
              onClick={onRemove}
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Remove question</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Loading Skeleton ───────────────────────────────────────────────────────────

function EditorSkeleton() {
  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-9 rounded-md" />
        <Skeleton className="h-7 w-48" />
      </div>
      <div className="space-y-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-9 w-72" />
      </div>
    </div>
  );
}

// ── Main Editor Component ──────────────────────────────────────────────────────

export function EventTypeEditor() {
  const queryClient = useQueryClient();
  const { selectedEventTypeId, navigateToEventType, setView, userId } = useAppStore();

  const isEditing = !!selectedEventTypeId;

  // Fetch existing event type when editing
  const {
    data: existingEventType,
    isLoading: isLoadingEventType,
  } = useQuery({
    queryKey: ['event-type', selectedEventTypeId],
    queryFn: () => getEventType(selectedEventTypeId!),
    enabled: isEditing,
  });

  // Fetch questions for the event type
  const { data: existingQuestions = [] } = useQuery({
    queryKey: ['questions', selectedEventTypeId],
    queryFn: () => getQuestions(selectedEventTypeId!),
    enabled: isEditing,
  });

  // Form
  const form = useForm<EventTypeFormValues>({
    resolver: zodResolver(eventTypeSchema),
    defaultValues: {
      title: '',
      duration: 30,
      description: '',
      location: 'in-person',
      locationUrl: '',
      color: PRESET_COLORS[0],
      slug: '',
      secret: false,
      minNotice: 0,
      bufferBefore: 0,
      bufferAfter: 0,
      questions: [],
    },
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const {
    fields: questionFields,
    append: appendQuestion,
    remove: removeQuestion,
    update: updateQuestionField,
  } = useFieldArray({
    control,
    name: 'questions',
  });

  const watchTitle = watch('title');
  const watchLocation = watch('location');
  const watchSlug = watch('slug');
  const watchColor = watch('color');
  const watchDuration = watch('duration');
  const watchBufferBefore = watch('bufferBefore');
  const watchBufferAfter = watch('bufferAfter');
  const watchMinNotice = watch('minNotice');

  // Auto-generate slug from title (only when creating new)
  const handleTitleChange = useCallback(
    (title: string) => {
      if (!isEditing || !existingEventType) {
        const newSlug = titleToSlug(title);
        setValue('slug', newSlug, { shouldValidate: true });
      }
    },
    [isEditing, existingEventType, setValue]
  );

  // Populate form when editing
  useEffect(() => {
    if (existingEventType && existingQuestions) {
      reset({
        title: existingEventType.title,
        duration: existingEventType.duration,
        description: existingEventType.description ?? '',
        location: existingEventType.location ?? 'in-person',
        locationUrl: existingEventType.locationUrl ?? '',
        color: existingEventType.color,
        slug: existingEventType.slug,
        secret: existingEventType.secret,
        minNotice: existingEventType.minNotice,
        bufferBefore: existingEventType.bufferBefore ?? 0,
        bufferAfter: existingEventType.bufferAfter ?? 0,
        questions: existingQuestions.map((q: BookingQuestion) => ({
          id: q.id,
          label: q.label,
          type: q.type,
          required: q.required,
          options: q.options ?? '',
        })),
      });
    }
  }, [existingEventType, existingQuestions, reset]);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<EventType> & { userId: string }) =>
      createEventType(data),
    onSuccess: async (newEventType) => {
      // Create questions for the new event type
      const questions = form.getValues('questions') ?? [];
      for (const q of questions) {
        try {
          await createQuestion({
            eventTypeId: newEventType.id,
            label: q.label,
            type: q.type,
            required: q.required,
            options: q.type === 'select' ? q.options ?? null : null,
            position: questions.indexOf(q),
          });
        } catch {
          // Silently continue - questions are supplementary
        }
      }
      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type created successfully');
      setView('event-types');
    },
    onError: () => {
      toast.error('Failed to create event type');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<EventType>;
    }) => updateEventType(id, data),
    onSuccess: async () => {
      if (selectedEventTypeId) {
        // Handle question updates
        const questions = form.getValues('questions') ?? [];
        const existingQIds = existingQuestions.map((q: BookingQuestion) => q.id);

        // Delete questions that were removed
        const newQIds = questions.filter((q) => q.id).map((q) => q.id);
        for (const eqId of existingQIds) {
          if (!newQIds.includes(eqId)) {
            try {
              await deleteQuestion(eqId);
            } catch {
              // Continue silently
            }
          }
        }

        // Create or update questions
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          try {
            if (q.id && existingQIds.includes(q.id)) {
              await updateQuestion(q.id, {
                label: q.label,
                type: q.type,
                required: q.required,
                options: q.type === 'select' ? q.options ?? null : null,
                position: i,
              });
            } else {
              await createQuestion({
                eventTypeId: selectedEventTypeId,
                label: q.label,
                type: q.type,
                required: q.required,
                options: q.type === 'select' ? q.options ?? null : null,
                position: i,
              });
            }
          } catch {
            // Continue silently
          }
        }
      }

      queryClient.invalidateQueries({ queryKey: ['event-types'] });
      queryClient.invalidateQueries({ queryKey: ['event-type', selectedEventTypeId] });
      queryClient.invalidateQueries({ queryKey: ['questions', selectedEventTypeId] });
      toast.success('Event type updated successfully');
      setView('event-types');
    },
    onError: () => {
      toast.error('Failed to update event type');
    },
  });

  const onSubmit = (data: EventTypeFormValues) => {
    const payload = {
      title: data.title,
      duration: data.duration,
      description: data.description || null,
      location: data.location || null,
      locationUrl: data.locationUrl || null,
      color: data.color,
      slug: data.slug,
      secret: data.secret,
      minNotice: data.minNotice,
      bufferBefore: data.bufferBefore,
      bufferAfter: data.bufferAfter,
      maxBookings: 1,
      active: true,
    };

    if (isEditing && selectedEventTypeId) {
      updateMutation.mutate({ id: selectedEventTypeId, data: payload });
    } else {
      if (!userId) { // FIXED: V6-H18 — Guard against null userId before create
        toast.error('You must be logged in to create an event type');
        return;
      }
      createMutation.mutate({ ...payload, userId });
    }
  };

  const handleCancel = () => {
    setView('event-types');
  };

  const isSaving =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  if (isEditing && isLoadingEventType) {
    return <EditorSkeleton />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-2xl mx-auto"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleCancel}
          className="h-9 w-9"
        >
          <ArrowLeft className="h-5 w-5" />
          <span className="sr-only">Back to event types</span>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {isEditing ? 'Edit Event Type' : 'New Event Type'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? 'Update your event type details.'
              : 'Create a new event type for people to book.'}
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* ── Event Details Section ── */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Event Details
            </h2>
            <p className="text-sm text-muted-foreground">
              Basic information about this event type.
            </p>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="transition-colors duration-200 peer-focus:text-emerald-600 dark:peer-focus:text-emerald-400">
              Event Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g., Quick Chat"
              {...register('title', {
                onChange: (e) => handleTitleChange(e.target.value),
              })}
              className={`transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.title ? 'border-destructive focus:ring-destructive/20 focus:border-destructive' : ''}`}
            />
            {errors.title && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-destructive">{errors.title.message}</motion.p>
            )}
          </div>

          {/* Duration */}
          <div className="space-y-1.5">
            <Label htmlFor="duration">
              Duration <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="duration"
              control={control}
              render={({ field }) => (
                <Select
                  value={String(field.value)}
                  onValueChange={(val) => field.onChange(Number(val))}
                >
                  <SelectTrigger
                    id="duration"
                    className={`w-48 transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 ${errors.duration ? 'border-destructive' : ''}`}
                  >
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATION_OPTIONS.map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        {d < 60 ? `${d} min` : d % 60 === 0 ? `${d / 60} hr` : `${Math.floor(d / 60)} hr ${d % 60} min`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.duration && (
              <p className="text-sm text-destructive">
                {errors.duration.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="transition-colors duration-200">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe what this event is about..."
              rows={3}
              {...register('description')}
              className={`transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 resize-none ${errors.description ? 'border-destructive' : ''}`}
            />
            {errors.description && (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Slug */}
          <div className="space-y-1.5">
            <Label htmlFor="slug">
              URL Slug <span className="text-destructive">*</span>
            </Label>
            <div className="flex items-center gap-0">
              <span className="inline-flex items-center h-9 px-3 rounded-l-md border border-r-0 bg-muted text-sm text-muted-foreground transition-colors duration-200">
                bookings.com/alex-johnson/
              </span>
              <Input
                id="slug"
                placeholder="quick-chat"
                {...register('slug')}
                className={`rounded-l-none font-mono transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.slug ? 'border-destructive focus:ring-destructive/20 focus:border-destructive' : ''}`}
              />
            </div>
            {errors.slug && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-destructive">{errors.slug.message}</motion.p>
            )}
          </div>

          {/* Color */}
          <div className="space-y-2">
            <Label>
              Color <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="color"
              control={control}
              render={({ field }) => (
                <ColorPicker
                  value={field.value}
                  onChange={field.onChange}
                  onThemeSelect={(theme) => {
                    // Set the location default matching the theme
                    setValue('location', theme.location, { shouldValidate: true });
                    // Clear location URL when switching to in-person
                    if (theme.location === 'in-person') {
                      setValue('locationUrl', '', { shouldValidate: true });
                    }
                  }}
                />
              )}
            />
            {errors.color && (
              <p className="text-sm text-destructive">{errors.color.message}</p>
            )}
          </div>
        </section>

        <Separator />

        {/* ── Location Section ── */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Location</h2>
            <p className="text-sm text-muted-foreground">
              Where will this event take place?
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="location">Location Type</Label>
            <Controller
              name="location"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value ?? 'in-person'}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger id="location" className="w-full sm:w-64">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATION_OPTIONS.map((loc) => (
                      <SelectItem key={loc.value} value={loc.value}>
                        {loc.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          {/* Location details (conditional) */}
          <AnimatePresence>
            {LOCATIONS_NEEDING_INPUT.includes(watchLocation ?? '') && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                {LOCATIONS_NEEDING_PHONE.includes(watchLocation ?? '') ? (
                  /* Phone number input */
                  <div className="space-y-1.5">
                    <Label htmlFor="locationUrl">
                      Phone Number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="locationUrl"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      {...register('locationUrl')}
                      className={`transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.locationUrl ? 'border-destructive' : ''}`}
                    />
                    {errors.locationUrl && (
                      <p className="text-sm text-destructive">
                        {errors.locationUrl.message}
                      </p>
                    )}
                  </div>
                ) : watchLocation === 'microsoft-teams' ? (
                  /* Microsoft Teams meeting link input */
                  <div className="space-y-1.5">
                    <Label htmlFor="locationUrl">
                      Microsoft Teams Meeting Link <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="locationUrl"
                      placeholder="https://teams.microsoft.com/l/meetup/..."
                      {...register('locationUrl')}
                      className={`transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.locationUrl ? 'border-destructive' : ''}`}
                    />
                    {errors.locationUrl && (
                      <p className="text-sm text-destructive">
                        {errors.locationUrl.message}
                      </p>
                    )}
                  </div>
                ) : watchLocation === 'custom' ? (
                  /* Custom URL input */
                  <div className="space-y-1.5">
                    <Label htmlFor="locationUrl">
                      Custom Link URL <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="locationUrl"
                      placeholder="https://your-custom-link.com/meeting"
                      {...register('locationUrl')}
                      className={`transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.locationUrl ? 'border-destructive' : ''}`}
                    />
                    {errors.locationUrl && (
                      <p className="text-sm text-destructive">
                        {errors.locationUrl.message}
                      </p>
                    )}
                  </div>
                ) : (
                  /* Default URL input (Google Meet, Zoom) */
                  <div className="space-y-1.5">
                    <Label htmlFor="locationUrl">
                      Location URL <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="locationUrl"
                      placeholder="https://meet.google.com/abc-defg-hij"
                      {...register('locationUrl')}
                      className={`transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.locationUrl ? 'border-destructive' : ''}`}
                    />
                    {errors.locationUrl && (
                      <p className="text-sm text-destructive">
                        {errors.locationUrl.message}
                      </p>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <Separator />

        {/* ── Buffer Times Card ── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className="relative overflow-hidden border-emerald-100 dark:border-emerald-900/50 hover:shadow-lg hover:shadow-emerald-100/50 dark:hover:shadow-emerald-900/20 transition-all duration-300 card-glow">
            {/* Gradient left accent bar */}
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-500 to-teal-500" />
            <CardHeader className="pb-3 pl-6">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50">
                  <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                Buffer Times
              </CardTitle>
              <CardDescription className="text-sm">
                Add time before or after events to prepare or wrap up.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pl-6">
              {/* Number inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="bufferBefore" className="text-xs font-medium text-muted-foreground">
                    Buffer Before
                  </Label>
                  <Controller
                    name="bufferBefore"
                    control={control}
                    render={({ field }) => (
                      <div className="relative">
                        <Input
                          id="bufferBefore"
                          type="number"
                          min={0}
                          max={120}
                          step={5}
                          value={field.value}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            field.onChange(isNaN(val) ? 0 : Math.min(120, Math.max(0, val)));
                          }}
                          className={`pr-16 h-10 transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.bufferBefore ? 'border-destructive' : ''}`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground pointer-events-none">
                          minutes
                        </span>
                      </div>
                    )}
                  />
                  {errors.bufferBefore && (
                    <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-destructive">
                      {errors.bufferBefore.message}
                    </motion.p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bufferAfter" className="text-xs font-medium text-muted-foreground">
                    Buffer After
                  </Label>
                  <Controller
                    name="bufferAfter"
                    control={control}
                    render={({ field }) => (
                      <div className="relative">
                        <Input
                          id="bufferAfter"
                          type="number"
                          min={0}
                          max={120}
                          step={5}
                          value={field.value}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            field.onChange(isNaN(val) ? 0 : Math.min(120, Math.max(0, val)));
                          }}
                          className={`pr-16 h-10 transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 ${errors.bufferAfter ? 'border-destructive' : ''}`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground pointer-events-none">
                          minutes
                        </span>
                      </div>
                    )}
                  />
                  {errors.bufferAfter && (
                    <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-destructive">
                      {errors.bufferAfter.message}
                    </motion.p>
                  )}
                </div>
              </div>

              {/* Quick preset buttons */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Quick Presets</Label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'No buffer', before: 0, after: 0 },
                    { label: '5 min each', before: 5, after: 5 },
                    { label: '15 min each', before: 15, after: 15 },
                    { label: '30 min each', before: 30, after: 30 },
                  ].map((preset) => {
                    const isActive = watchBufferBefore === preset.before && watchBufferAfter === preset.after;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setValue('bufferBefore', preset.before, { shouldValidate: true });
                          setValue('bufferAfter', preset.after, { shouldValidate: true });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                          isActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
                            : 'bg-background border-border text-muted-foreground hover:border-emerald-200 dark:hover:border-emerald-800 hover:text-foreground'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visual timeline preview */}
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">Timeline Preview</Label>
                <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/20 to-teal-50/10 dark:from-emerald-950/20 dark:to-teal-950/10 p-4">
                  <div className="flex items-stretch gap-0.5 h-14 rounded-lg overflow-hidden">
                    {/* Buffer Before */}
                    <motion.div
                      key={`before-${watchBufferBefore}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.3, ease: [0, 0, 0.2, 1] as const }}
                      className="flex items-center justify-center rounded-l-lg"
                      style={{
                        width: `${Math.max((watchBufferBefore / (watchBufferBefore + watchDuration + watchBufferAfter)) * 100, watchBufferBefore > 0 ? 8 : 0)}%`,
                        backgroundColor: watchBufferBefore > 0 ? '#F59E0B' : 'transparent',
                        minWidth: watchBufferBefore > 0 ? '2rem' : '0',
                      }}
                    >
                      {watchBufferBefore > 0 && (
                        <span className="text-[10px] font-bold text-white drop-shadow-sm whitespace-nowrap px-1">
                          {watchBufferBefore}m
                        </span>
                      )}
                    </motion.div>

                    {/* Event Duration */}
                    <motion.div
                      key={`duration-${watchDuration}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.3, delay: 0.1, ease: [0, 0, 0.2, 1] as const }}
                      className="flex items-center justify-center rounded-lg"
                      style={{
                        width: `${(watchDuration / (watchBufferBefore + watchDuration + watchBufferAfter)) * 100}%`,
                        backgroundColor: '#10B981',
                        minWidth: '3rem',
                      }}
                    >
                      <span className="text-[10px] font-bold text-white drop-shadow-sm whitespace-nowrap px-1">
                        {watchDuration}m
                      </span>
                    </motion.div>

                    {/* Buffer After */}
                    <motion.div
                      key={`after-${watchBufferAfter}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.3, delay: 0.2, ease: [0, 0, 0.2, 1] as const }}
                      className="flex items-center justify-center rounded-r-lg"
                      style={{
                        width: `${Math.max((watchBufferAfter / (watchBufferBefore + watchDuration + watchBufferAfter)) * 100, watchBufferAfter > 0 ? 8 : 0)}%`,
                        backgroundColor: watchBufferAfter > 0 ? '#14B8A6' : 'transparent',
                        minWidth: watchBufferAfter > 0 ? '2rem' : '0',
                      }}
                    >
                      {watchBufferAfter > 0 && (
                        <span className="text-[10px] font-bold text-white drop-shadow-sm whitespace-nowrap px-1">
                          {watchBufferAfter}m
                        </span>
                      )}
                    </motion.div>
                  </div>

                  {/* Legend */}
                  <div className="flex items-center gap-4 mt-3">
                    {watchBufferBefore > 0 && (
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#F59E0B' }} />
                        <span className="text-[10px] text-muted-foreground font-medium">Buffer Before</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#10B981' }} />
                      <span className="text-[10px] text-muted-foreground font-medium">Event</span>
                    </div>
                    {watchBufferAfter > 0 && (
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: '#14B8A6' }} />
                        <span className="text-[10px] text-muted-foreground font-medium">Buffer After</span>
                      </div>
                    )}
                  </div>

                  {/* Total time */}
                  <div className="mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-900/50">
                    <span className="text-[10px] text-muted-foreground">
                      Total blocked time: <span className="font-semibold text-foreground">{watchBufferBefore + watchDuration + watchBufferAfter} min</span>
                      {(watchBufferBefore + watchBufferAfter) > 0 && (
                        <span className="text-muted-foreground"> ({watchDuration}m event + {watchBufferBefore + watchBufferAfter}m buffer)</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.section>

        {/* ── Scheduling Notice Card ── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card className="relative overflow-hidden border-emerald-100 dark:border-emerald-900/50 hover:shadow-lg hover:shadow-emerald-100/50 dark:hover:shadow-emerald-900/20 transition-all duration-300 card-glow">
            {/* Gradient left accent bar */}
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 to-orange-500" />
            <CardHeader className="pb-3 pl-6">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-amber-50 dark:bg-amber-950/50">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                Scheduling Notice
              </CardTitle>
              <CardDescription className="text-sm">
                How far in advance can people book?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pl-6">
              <div className="space-y-1.5">
                <Label htmlFor="minNotice" className="text-xs font-medium text-muted-foreground">
                  Minimum Notice
                </Label>
                <Controller
                  name="minNotice"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(val) => field.onChange(Number(val))}
                    >
                      <SelectTrigger
                        id="minNotice"
                        className="w-full sm:w-64 h-10 transition-all duration-200 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 dark:focus:ring-amber-500/30 dark:focus:border-amber-600 hover:border-amber-200 dark:hover:border-amber-800"
                      >
                        <SelectValue placeholder="Select minimum notice" />
                      </SelectTrigger>
                      <SelectContent>
                        {MIN_NOTICE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={String(opt.value)}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* Friendly label display */}
              {watchMinNotice > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 px-3 py-2"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                  <span className="text-xs text-amber-700 dark:text-amber-300">
                    Invitees must book at least{' '}
                    <span className="font-semibold">
                      {MIN_NOTICE_OPTIONS.find(o => o.value === watchMinNotice)?.label ?? `${watchMinNotice} minutes`}
                    </span>{' '}
                    in advance
                  </span>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.section>

        {/* ── Secret Event Toggle ── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <div className="flex items-center justify-between rounded-xl border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/20 p-4 transition-colors duration-200 hover:border-emerald-200 dark:hover:border-emerald-800/50">
            <div className="space-y-0.5">
              <Label className="text-base">Secret Event</Label>
              <p className="text-sm text-muted-foreground">
                This event type won&apos;t appear on your public booking page.
              </p>
            </div>
            <Controller
              name="secret"
              control={control}
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  className="data-[state=checked]:bg-emerald-500"
                />
              )}
            />
          </div>
        </motion.section>

        <Separator />

        {/* ── Booking Questions Section ── */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Booking Questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Add custom questions for invitees when they book.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendQuestion({
                  label: '',
                  type: 'text',
                  required: false,
                  options: '',
                })
              }
              className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:hover:bg-emerald-950/30"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Question
            </Button>
          </div>

          <AnimatePresence>
            {questionFields.length > 0 ? (
              <div className="space-y-3">
                {questionFields.map((field, index) => (
                  <QuestionCard
                    key={field.id}
                    question={form.getValues(`questions.${index}`)}
                    index={index}
                    onRemove={() => removeQuestion(index)}
                    onUpdate={(fieldName, value) => {
                      const current = form.getValues(`questions.${index}`);
                      updateQuestionField(index, {
                        ...current,
                        [fieldName]: value,
                      });
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="relative text-center py-10 rounded-xl border border-dashed border-emerald-200 dark:border-emerald-800/50 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/40 to-teal-50/30 dark:from-emerald-950/20 dark:to-teal-950/10" />
                <div className="relative z-10">
                  <p className="text-sm text-muted-foreground">
                    No custom questions yet. Add questions to collect more
                    information from invitees.
                  </p>
                </div>
              </div>
            )}
          </AnimatePresence>
        </section>

        <Separator />

        {/* ── Action Buttons ── */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSaving}
            className="transition-all duration-200 hover:border-emerald-200 dark:hover:border-emerald-800 hover:scale-[1.01] active:scale-[0.99]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white min-w-[120px] shadow-lg shadow-emerald-200/40 dark:shadow-emerald-900/30 hover:shadow-xl hover:scale-[1.01] active:scale-95 btn-flash transition-all duration-200"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              'Save Changes'
            ) : (
              'Create Event Type'
            )}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
