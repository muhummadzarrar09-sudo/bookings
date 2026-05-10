'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '@/lib/store';
import { getEventTypes } from '@/lib/api';
import type { BookingQuestion, EventType } from '@/lib/types';
import {
  HelpCircle,
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  ListPlus,
  ArrowRight,
  Search,
  Copy,
  MoreVertical,
  Check,
  MessageSquare,
  Phone,
  AlignLeft,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────────────────────

interface ManagedQuestion {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'phone';
  required: boolean;
  options: string[];
  eventTypeIds: string[];
  position: number;
}

// ── Mock Initial Data ──────────────────────────────────────────────────────────

const initialQuestions: ManagedQuestion[] = [
  {
    id: 'q-1',
    label: 'What is the main topic you want to discuss?',
    type: 'select',
    required: true,
    options: ['Product Demo', 'Technical Support', 'Billing', 'General Inquiry'],
    eventTypeIds: ['et-1', 'et-2'],
    position: 0,
  },
  {
    id: 'q-2',
    label: 'Please share any additional details about your meeting',
    type: 'textarea',
    required: false,
    options: [],
    eventTypeIds: ['et-1', 'et-3'],
    position: 1,
  },
  {
    id: 'q-3',
    label: 'What is your phone number for follow-up?',
    type: 'phone',
    required: true,
    options: [],
    eventTypeIds: ['et-2'],
    position: 2,
  },
  {
    id: 'q-4',
    label: 'How did you hear about us?',
    type: 'select',
    required: false,
    options: ['Google', 'Social Media', 'Referral', 'Other'],
    eventTypeIds: ['et-1', 'et-2', 'et-3'],
    position: 3,
  },
];

// ── Helpers ────────────────────────────────────────────────────────────────────

function typeBadgeConfig(type: string) {
  switch (type) {
    case 'text':
      return {
        className: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25',
        icon: MessageSquare,
        label: 'Text',
      };
    case 'textarea':
      return {
        className: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/25',
        icon: AlignLeft,
        label: 'Textarea',
      };
    case 'select':
      return {
        className: 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/25',
        icon: ChevronDown,
        label: 'Select',
      };
    case 'phone':
      return {
        className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/25',
        icon: Phone,
        label: 'Phone',
      };
    default:
      return {
        className: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
        icon: MessageSquare,
        label: 'Text',
      };
  }
}

// ── Question Card ──────────────────────────────────────────────────────────────

function QuestionCard({
  question,
  eventTypes,
  onEdit,
  onDelete,
  onDuplicate,
  expanded,
  onToggleExpand,
}: {
  question: ManagedQuestion;
  eventTypes: EventType[];
  onEdit: (q: ManagedQuestion) => void;
  onDelete: (id: string) => void;
  onDuplicate: (q: ManagedQuestion) => void;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  const typeConfig = typeBadgeConfig(question.type);
  const TypeIcon = typeConfig.icon;
  const usedInEvents = eventTypes.filter((et) => question.eventTypeIds.includes(et.id));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, transition: { duration: 0.2 } }}
      transition={{ duration: 0.25 }}
    >
      <Card className="overflow-hidden border-0 shadow-md hover:shadow-lg transition-all duration-300 card-glow gradient-border">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {/* Drag handle */}
            <div className="shrink-0 mt-1 cursor-grab opacity-40 hover:opacity-70 transition-opacity">
              <GripVertical className="size-4 text-muted-foreground" />
            </div>

            {/* Main content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground leading-snug">
                    {question.label}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {/* Type badge */}
                    <Badge
                      variant="outline"
                      className={`${typeConfig.className} text-[11px] font-medium px-2 py-0.5`}
                    >
                      <TypeIcon className="size-3 mr-1" />
                      {typeConfig.label}
                    </Badge>
                    {/* Required badge */}
                    {question.required && (
                      <Badge className="bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/25 text-[11px] font-medium px-2 py-0 border">
                        Required
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                    onClick={() => onEdit(question)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    onClick={() => onDelete(question.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-foreground"
                      >
                        <MoreVertical className="size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onDuplicate(question)}>
                        <Copy className="size-3.5 mr-2" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={onToggleExpand}>
                        <AlignLeft className="size-3.5 mr-2" />
                        {expanded ? 'Collapse' : 'Expand Details'}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Used in event types indicator */}
              <div className="mt-2.5 flex items-center gap-1.5">
                <ArrowRight className="size-3 text-muted-foreground/60" />
                <span className="text-[11px] text-muted-foreground">
                  Used in {usedInEvents.length} event type{usedInEvents.length !== 1 ? 's' : ''}
                </span>
                {usedInEvents.length > 0 && (
                  <div className="flex items-center gap-1 ml-1">
                    {usedInEvents.slice(0, 3).map((et) => (
                      <Badge
                        key={et.id}
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0 bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-800/50"
                      >
                        {et.title}
                      </Badge>
                    ))}
                    {usedInEvents.length > 3 && (
                      <span className="text-[10px] text-muted-foreground">
                        +{usedInEvents.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Expandable options (for Select type) */}
              <AnimatePresence>
                {expanded && question.type === 'select' && question.options.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <Separator className="my-3" />
                    <div>
                      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Options
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {question.options.map((opt, i) => (
                          <Badge
                            key={i}
                            variant="outline"
                            className="text-[11px] font-normal bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/25"
                          >
                            <span className="text-muted-foreground mr-1">{i + 1}.</span>
                            {opt}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Create/Edit Question Dialog ────────────────────────────────────────────────

function QuestionDialog({
  open,
  onOpenChange,
  question,
  eventTypes,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question: ManagedQuestion | null;
  eventTypes: EventType[];
  onSave: (data: Omit<ManagedQuestion, 'id' | 'position'> & { id?: string; position?: number }) => void;
}) {
  const isEditing = !!question;
  const [label, setLabel] = useState('');
  const [type, setType] = useState<ManagedQuestion['type']>('text');
  const [required, setRequired] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [newOption, setNewOption] = useState('');
  const [selectedEventTypeIds, setSelectedEventTypeIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Reset form when dialog opens
  const resetForm = () => {
    if (question) {
      setLabel(question.label);
      setType(question.type);
      setRequired(question.required);
      setOptions([...question.options]);
      setSelectedEventTypeIds([...question.eventTypeIds]);
    } else {
      setLabel('');
      setType('text');
      setRequired(false);
      setOptions([]);
      setSelectedEventTypeIds([]);
    }
    setNewOption('');
    setSaving(false);
  };

  // Call reset when dialog opens
  const handleOpenChange = (val: boolean) => {
    if (val) resetForm();
    onOpenChange(val);
  };

  const addOption = () => {
    const trimmed = newOption.trim();
    if (!trimmed) return;
    if (options.includes(trimmed)) {
      toast.error('Option already exists');
      return;
    }
    setOptions((prev) => [...prev, trimmed]);
    setNewOption('');
  };

  const removeOption = (index: number) => {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleEventTypeId = (etId: string) => {
    setSelectedEventTypeIds((prev) =>
      prev.includes(etId) ? prev.filter((id) => id !== etId) : [...prev, etId]
    );
  };

  const handleSave = async () => {
    if (!label.trim()) {
      toast.error('Question text is required');
      return;
    }
    if (type === 'select' && options.length < 2) {
      toast.error('Select questions need at least 2 options');
      return;
    }

    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 400));

    onSave({
      id: question?.id,
      position: question?.position,
      label: label.trim(),
      type,
      required,
      options: type === 'select' ? options : [],
      eventTypeIds: selectedEventTypeIds,
    });

    setSaving(false);
    onOpenChange(false);
    toast.success(isEditing ? 'Question updated successfully' : 'Question created successfully');
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="size-7 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
              <ListPlus className="size-4 text-white" />
            </div>
            {isEditing ? 'Edit Question' : 'Create Question'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Modify your booking question settings below.'
              : 'Add a custom question to ask when someone books an event.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Question text */}
          <div className="space-y-2">
            <Label htmlFor="q-label" className="text-sm font-medium">
              Question Text
            </Label>
            <Input
              id="q-label"
              placeholder="e.g. What would you like to discuss?"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="transition-all duration-200 focus:ring-1 focus:ring-emerald-300"
            />
          </div>

          {/* Question type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Question Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as ManagedQuestion['type'])}>
              <SelectTrigger className="transition-all duration-200 focus:ring-1 focus:ring-emerald-300">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="size-3.5 text-emerald-600" />
                    <span>Text</span>
                    <span className="text-xs text-muted-foreground">— Single line input</span>
                  </div>
                </SelectItem>
                <SelectItem value="textarea">
                  <div className="flex items-center gap-2">
                    <AlignLeft className="size-3.5 text-teal-600" />
                    <span>Textarea</span>
                    <span className="text-xs text-muted-foreground">— Multi-line input</span>
                  </div>
                </SelectItem>
                <SelectItem value="select">
                  <div className="flex items-center gap-2">
                    <ChevronDown className="size-3.5 text-violet-600" />
                    <span>Select</span>
                    <span className="text-xs text-muted-foreground">— Dropdown options</span>
                  </div>
                </SelectItem>
                <SelectItem value="phone">
                  <div className="flex items-center gap-2">
                    <Phone className="size-3.5 text-amber-600" />
                    <span>Phone</span>
                    <span className="text-xs text-muted-foreground">— Phone number input</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Required toggle */}
          <div className="flex items-center justify-between py-1">
            <div>
              <Label className="text-sm font-medium">Required</Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Bookers must answer this question
              </p>
            </div>
            <Switch
              checked={required}
              onCheckedChange={setRequired}
            />
          </div>

          {/* Options for Select type */}
          {type === 'select' && (
            <div className="space-y-3 p-3 rounded-lg bg-violet-50/50 border border-violet-100 dark:bg-violet-500/5 dark:border-violet-800/30">
              <Label className="text-sm font-medium text-violet-700 dark:text-violet-400">
                Options
              </Label>
              <div className="space-y-2">
                {options.map((opt, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2"
                  >
                    <span className="size-5 rounded-full bg-violet-200 dark:bg-violet-500/20 text-violet-700 dark:text-violet-400 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="flex-1 text-sm text-foreground">{opt}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-6 text-muted-foreground hover:text-rose-500"
                      onClick={() => removeOption(i)}
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </motion.div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Add an option..."
                  value={newOption}
                  onChange={(e) => setNewOption(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addOption();
                    }
                  }}
                  className="text-sm h-8"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addOption}
                  disabled={!newOption.trim()}
                  className="shrink-0 border-violet-200 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:text-violet-400 dark:hover:bg-violet-950/50"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
              {options.length < 2 && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  Add at least 2 options for a select question
                </p>
              )}
            </div>
          )}

          <Separator />

          {/* Assign to event types */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Assign to Event Types</Label>
            {eventTypes.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">
                No event types available. Create event types first.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                {eventTypes.map((et) => (
                  <label
                    key={et.id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                  >
                    <Checkbox
                      checked={selectedEventTypeIds.includes(et.id)}
                      onCheckedChange={() => toggleEventTypeId(et.id)}
                    />
                    <div
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: et.color || '#10B981' }}
                    />
                    <span className="text-sm text-foreground">{et.title}</span>
                    <span className="text-[11px] text-muted-foreground ml-auto">
                      {et.duration}min
                    </span>
                  </label>
                ))}
              </div>
            )}
            {selectedEventTypeIds.length > 0 && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <Check className="size-3 inline mr-1" />
                Assigned to {selectedEventTypeIds.length} event type{selectedEventTypeIds.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="text-white bg-emerald-500 hover:bg-emerald-600 shadow-md shadow-emerald-500/20"
          >
            {saving ? (
              <motion.div
                className="size-4 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <>
                <Check className="size-4 mr-1.5" />
                {isEditing ? 'Update Question' : 'Create Question'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Questions Manager Component ───────────────────────────────────────────

export function QuestionsManager() {
  const userId = useAppStore((s) => s.userId);
  const queryClient = useQueryClient();
  const [questions, setQuestions] = useState<ManagedQuestion[]>(initialQuestions);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<ManagedQuestion | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortType, setSortType] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Fetch event types
  const { data: eventTypes = [], isLoading: eventTypesLoading } = useQuery({
    queryKey: ['eventTypes', userId],
    queryFn: () => getEventTypes(userId!),
    enabled: !!userId,
  });

  // Create question mutation
  const createMutation = useMutation({
    mutationFn: async (data: Omit<ManagedQuestion, 'id' | 'position'>) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return data;
    },
    onSuccess: (data) => {
      const newQ: ManagedQuestion = {
        ...data,
        id: `q-${Date.now()}`,
        position: questions.length,
      };
      setQuestions((prev) => [...prev, newQ]);
      queryClient.invalidateQueries({ queryKey: ['eventTypes'] });
    },
  });

  // Update question mutation
  const updateMutation = useMutation({
    mutationFn: async (data: ManagedQuestion) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return data;
    },
    onSuccess: (data) => {
      setQuestions((prev) =>
        prev.map((q) => (q.id === data.id ? data : q))
      );
      queryClient.invalidateQueries({ queryKey: ['eventTypes'] });
    },
  });

  // Delete question mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return id;
    },
    onSuccess: (id) => {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      queryClient.invalidateQueries({ queryKey: ['eventTypes'] });
    },
  });

  // Stats
  const stats = useMemo(() => {
    const total = questions.length;
    const required = questions.filter((q) => q.required).length;
    const eventTypeIdsWithQuestions = new Set(questions.flatMap((q) => q.eventTypeIds));
    return {
      total,
      required,
      eventTypesUsing: eventTypeIdsWithQuestions.size,
    };
  }, [questions]);

  // Filter & sort
  const filteredQuestions = useMemo(() => {
    let result = [...questions];

    // Filter by search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (question) =>
          question.label.toLowerCase().includes(q) ||
          question.type.toLowerCase().includes(q) ||
          question.options.some((opt) => opt.toLowerCase().includes(q))
      );
    }

    // Filter by type
    if (sortType !== 'all') {
      result = result.filter((question) => question.type === sortType);
    }

    // Sort by position
    result.sort((a, b) => a.position - b.position);

    return result;
  }, [questions, searchQuery, sortType]);

  // Handlers
  const handleCreate = () => {
    setEditingQuestion(null);
    setDialogOpen(true);
  };

  const handleEdit = (question: ManagedQuestion) => {
    setEditingQuestion(question);
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    const question = questions.find((q) => q.id === id);
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success(`"${question?.label}" deleted`);
      },
    });
  };

  const handleDuplicate = (question: ManagedQuestion) => {
    const newQ: ManagedQuestion = {
      ...question,
      id: `q-${Date.now()}`,
      label: `${question.label} (Copy)`,
      position: questions.length,
    };
    setQuestions((prev) => [...prev, newQ]);
    toast.success('Question duplicated');
  };

  const handleSave = (data: Omit<ManagedQuestion, 'id' | 'position'> & { id?: string; position?: number }) => {
    if (data.id) {
      // Update
      updateMutation.mutate({ ...data, id: data.id, position: data.position ?? 0 } as ManagedQuestion);
    } else {
      // Create
      createMutation.mutate(data);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-5xl">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <HelpCircle className="size-5 text-white" />
            </div>
            Custom Questions
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 ml-0 sm:ml-12">
            Manage questions asked when booking
          </p>
        </div>

        <Button
          onClick={handleCreate}
          className="text-white bg-emerald-500 hover:bg-emerald-600 gap-1.5 shadow-md shadow-emerald-500/20"
        >
          <Plus className="size-4" />
          Create Question
        </Button>
      </motion.div>

      {/* ── Stats Row ─────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="grid grid-cols-3 gap-3"
      >
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-0.5 bg-gradient-to-r from-emerald-400 to-emerald-600" />
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{stats.total}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Total Questions</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-0.5 bg-gradient-to-r from-rose-400 to-rose-600" />
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{stats.required}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Required Questions</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-0.5 bg-gradient-to-r from-teal-400 to-teal-600" />
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">{stats.eventTypesUsing}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Event Types Using</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Filter / Sort Bar ─────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
        className="flex flex-col sm:flex-row items-start sm:items-center gap-3"
      >
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search questions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm bg-card transition-all duration-200 focus:ring-1 focus:ring-emerald-300"
          />
        </div>
        <Select value={sortType} onValueChange={setSortType}>
          <SelectTrigger className="w-full sm:w-44 h-9 text-sm">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="text">
              <div className="flex items-center gap-2">
                <MessageSquare className="size-3.5 text-emerald-600" />
                Text
              </div>
            </SelectItem>
            <SelectItem value="textarea">
              <div className="flex items-center gap-2">
                <AlignLeft className="size-3.5 text-teal-600" />
                Textarea
              </div>
            </SelectItem>
            <SelectItem value="select">
              <div className="flex items-center gap-2">
                <ChevronDown className="size-3.5 text-violet-600" />
                Select
              </div>
            </SelectItem>
            <SelectItem value="phone">
              <div className="flex items-center gap-2">
                <Phone className="size-3.5 text-amber-600" />
                Phone
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* ── Questions List ──────────────────────────────────────────────── */}
      {filteredQuestions.length > 0 ? (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredQuestions.map((question, i) => (
              <QuestionCard
                key={question.id}
                question={question}
                eventTypes={eventTypes}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onDuplicate={handleDuplicate}
                expanded={expandedId === question.id}
                onToggleExpand={() => toggleExpand(question.id)}
              />
            ))}
          </AnimatePresence>

          {filteredQuestions.length !== questions.length && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-muted-foreground text-center pt-2"
            >
              Showing {filteredQuestions.length} of {questions.length} questions
            </motion.p>
          )}
        </div>
      ) : questions.length > 0 ? (
        /* No results for filter */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-0 shadow-sm">
            <CardContent className="p-8 text-center">
              <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                <Search className="size-6 text-muted-foreground/40" />
              </div>
              <h3 className="text-base font-semibold text-foreground mb-1">No matching questions</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Try adjusting your search or filter criteria
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setSortType('all');
                }}
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
              >
                Clear Filters
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        /* Empty state — no questions at all */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-0 shadow-sm overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600" />
            <CardContent className="p-10 text-center">
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                className="size-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-500/15 dark:to-teal-500/15 flex items-center justify-center mx-auto mb-5 shadow-sm"
              >
                <HelpCircle className="size-8 text-emerald-500/60" />
              </motion.div>
              <h3 className="text-lg font-semibold text-foreground mb-1.5">
                No custom questions yet
              </h3>
              <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto leading-relaxed">
                Create custom questions to gather important information from bookers before meetings.
                Add text inputs, dropdowns, or phone number fields.
              </p>
              <Button
                onClick={handleCreate}
                className="text-white bg-emerald-500 hover:bg-emerald-600 gap-1.5 shadow-md shadow-emerald-500/20"
              >
                <Plus className="size-4" />
                Create Your First Question
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ── Question Dialog ──────────────────────────────────────────────── */}
      <QuestionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        question={editingQuestion}
        eventTypes={eventTypes}
        onSave={handleSave}
      />
    </div>
  );
}
