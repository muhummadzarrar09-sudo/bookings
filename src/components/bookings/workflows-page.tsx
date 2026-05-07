'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch,
  Zap,
  Mail,
  Clock,
  Users,
  Filter,
  ArrowRight,
  Plus,
  Check,
  X,
  Sparkles,
  CalendarClock,
  MessageSquare,
  Send,
  Timer,
  ToggleLeft,
  Copy,
  ExternalLink,
  ChevronRight,
  Play,
  Pause,
  Settings2,
  Globe,
  Bell,
  FileText,
  BarChart3,
  Shield,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

// ── Types ──────────────────────────────────────────────────────────────────────

interface WorkflowAction {
  id: string;
  type: 'email' | 'sms' | 'webhook' | 'delay' | 'condition' | 'update';
  label: string;
  description: string;
  icon: React.ElementType;
  color: string;
  configured: boolean;
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger: string;
  triggerIcon: React.ElementType;
  actions: WorkflowAction[];
  enabled: boolean;
  category: 'booking' | 'reminder' | 'followup' | 'routing';
  lastRun?: string;
  runCount: number;
}

// ── Data ───────────────────────────────────────────────────────────────────────

const INITIAL_WORKFLOWS: Workflow[] = [
  {
    id: 'wf-1',
    name: 'New Booking Confirmation',
    description: 'Automatically send a confirmation email when a new booking is created',
    trigger: 'booking.created',
    triggerIcon: CalendarClock,
    actions: [
      { id: 'a1', type: 'email', label: 'Send Confirmation Email', description: 'To invitee with calendar attachment', icon: Mail, color: '#10B981', configured: true },
      { id: 'a2', type: 'webhook', label: 'Notify CRM', description: 'Push booking data to Salesforce', icon: Globe, color: '#8B5CF6', configured: true },
    ],
    enabled: true,
    category: 'booking',
    runCount: 142,
    lastRun: '2 hours ago',
  },
  {
    id: 'wf-2',
    name: '24h Reminder',
    description: 'Send a reminder email and SMS 24 hours before the event',
    trigger: 'booking.upcoming',
    triggerIcon: Bell,
    actions: [
      { id: 'a3', type: 'delay', label: 'Wait 24h before event', description: 'Delay until 24 hours before start time', icon: Timer, color: '#F59E0B', configured: true },
      { id: 'a4', type: 'email', label: 'Send Reminder Email', description: 'With reschedule/cancel links', icon: Mail, color: '#10B981', configured: true },
      { id: 'a5', type: 'sms', label: 'Send SMS Reminder', description: 'Short text reminder (PRO)', icon: MessageSquare, color: '#EF4444', configured: false },
    ],
    enabled: true,
    category: 'reminder',
    runCount: 89,
    lastRun: '1 day ago',
  },
  {
    id: 'wf-3',
    name: 'Post-Event Follow-Up',
    description: 'Send a follow-up email after the event ends with a feedback link',
    trigger: 'booking.completed',
    triggerIcon: Check,
    actions: [
      { id: 'a6', type: 'delay', label: 'Wait 1 hour after event', description: 'Delay for 1 hour post-event', icon: Timer, color: '#F59E0B', configured: true },
      { id: 'a7', type: 'email', label: 'Send Thank You Email', description: 'With feedback form link', icon: Mail, color: '#10B981', configured: true },
      { id: 'a8', type: 'webhook', label: 'Log to Analytics', description: 'Track completion in Mixpanel', icon: BarChart3, color: '#6366F1', configured: true },
    ],
    enabled: false,
    category: 'followup',
    runCount: 0,
  },
  {
    id: 'wf-4',
    name: 'Round Robin Assignment',
    description: 'Distribute bookings evenly among team members based on availability',
    trigger: 'booking.created',
    triggerIcon: Users,
    actions: [
      { id: 'a9', type: 'condition', label: 'Check Team Availability', description: 'Find available team member for time slot', icon: Filter, color: '#14B8A6', configured: true },
      { id: 'a10', type: 'update', label: 'Assign to Team Member', description: 'Set host to selected team member', icon: Users, color: '#F59E0B', configured: true },
      { id: 'a11', type: 'email', label: 'Notify Assigned Member', description: 'Send assignment notification', icon: Mail, color: '#10B981', configured: true },
    ],
    enabled: false,
    category: 'routing',
    runCount: 0,
  },
  {
    id: 'wf-5',
    name: 'No-Show Detection',
    description: 'Detect when an invitee doesn\'t show up and send a follow-up',
    trigger: 'booking.noshow',
    triggerIcon: X,
    actions: [
      { id: 'a12', type: 'delay', label: 'Wait 10 min after start', description: 'Check attendance after 10 minutes', icon: Timer, color: '#F59E0B', configured: true },
      { id: 'a13', type: 'email', label: 'Send Reschedule Offer', description: 'Offer to reschedule the booking', icon: Mail, color: '#10B981', configured: false },
    ],
    enabled: false,
    category: 'followup',
    runCount: 0,
  },
  {
    id: 'wf-6',
    name: 'Cancellation Handling',
    description: 'Notify host and update calendar when a booking is cancelled',
    trigger: 'booking.cancelled',
    triggerIcon: X,
    actions: [
      { id: 'a14', type: 'email', label: 'Notify Host', description: 'Send cancellation notice to host', icon: Mail, color: '#10B981', configured: true },
      { id: 'a15', type: 'webhook', label: 'Update CRM', description: 'Remove event from CRM pipeline', icon: Globe, color: '#8B5CF6', configured: true },
    ],
    enabled: true,
    category: 'booking',
    runCount: 23,
    lastRun: '5 days ago',
  },
];

// ── Category Config ────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 'all', label: 'All Workflows', icon: GitBranch, color: 'text-foreground' },
  { id: 'booking', label: 'Booking Events', icon: CalendarClock, color: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'reminder', label: 'Reminders', icon: Bell, color: 'text-amber-600 dark:text-amber-400' },
  { id: 'followup', label: 'Follow-ups', icon: Send, color: 'text-teal-600 dark:text-teal-400' },
  { id: 'routing', label: 'Routing', icon: Users, color: 'text-violet-600 dark:text-violet-400' },
] as const;

// ── Component ──────────────────────────────────────────────────────────────────

export function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>(INITIAL_WORKFLOWS);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [expandedWorkflow, setExpandedWorkflow] = useState<string | null>(null);

  const filteredWorkflows = activeCategory === 'all'
    ? workflows
    : workflows.filter((w) => w.category === activeCategory);

  const enabledCount = workflows.filter((w) => w.enabled).length;
  const totalRuns = workflows.reduce((acc, w) => acc + w.runCount, 0);

  const toggleWorkflow = (id: string) => {
    setWorkflows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const newEnabled = !w.enabled;
        toast.success(newEnabled ? `"${w.name}" enabled` : `"${w.name}" disabled`);
        return { ...w, enabled: newEnabled };
      })
    );
  };

  const duplicateWorkflow = (wf: Workflow) => {
    const newWf: Workflow = {
      ...wf,
      id: `wf-${Date.now()}`,
      name: `${wf.name} (Copy)`,
      enabled: false,
      runCount: 0,
      lastRun: undefined,
    };
    setWorkflows((prev) => [...prev, newWf]);
    toast.success(`Duplicated "${wf.name}"`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold tracking-tight flex items-center gap-2"
        >
          <GitBranch className="size-6 text-emerald-600 dark:text-emerald-400" />
          Workflows
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="text-muted-foreground"
        >
          Automate actions based on booking events. Create custom workflows to streamline your scheduling.
        </motion.p>
      </div>

      {/* Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <GitBranch className="size-5 mx-auto mb-1 text-emerald-500" />
            <p className="text-2xl font-bold">{workflows.length}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <Play className="size-5 mx-auto mb-1 text-emerald-500" />
            <p className="text-2xl font-bold">{enabledCount}</p>
            <p className="text-xs text-muted-foreground">Active</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <Zap className="size-5 mx-auto mb-1 text-amber-500" />
            <p className="text-2xl font-bold">{totalRuns}</p>
            <p className="text-xs text-muted-foreground">Total Runs</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <Shield className="size-5 mx-auto mb-1 text-violet-500" />
            <p className="text-2xl font-bold">
              {new Set(workflows.flatMap((w) => w.actions.filter((a) => a.configured).map((a) => a.type))).size}
            </p>
            <p className="text-xs text-muted-foreground">Action Types</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Category Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 }}
      >
        <Tabs value={activeCategory} onValueChange={setActiveCategory}>
          <TabsList className="bg-muted/50 p-1 h-auto flex-wrap">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const count = cat.id === 'all' ? workflows.length : workflows.filter((w) => w.category === cat.id).length;
              return (
                <TabsTrigger
                  key={cat.id}
                  value={cat.id}
                  className="gap-1.5 text-xs data-[state=active]:bg-emerald-500 data-[state=active]:text-white"
                >
                  <Icon className="size-3.5" />
                  {cat.label}
                  <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4">
                    {count}
                  </Badge>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Create Workflow Button */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14 }}
        className="flex items-center gap-3"
      >
        <Button
          className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900/30"
          onClick={() => toast.info('Workflow builder coming soon!')}
        >
          <Plus className="size-4" />
          Create Workflow
        </Button>
        <Button
          variant="outline"
          className="gap-2 text-xs"
          onClick={() => toast.info('Templates coming soon!')}
        >
          <FileText className="size-3.5" />
          Browse Templates
        </Button>
      </motion.div>

      <Separator />

      {/* Workflows List */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredWorkflows.map((wf, index) => {
            const isExpanded = expandedWorkflow === wf.id;
            const TriggerIcon = wf.triggerIcon;
            const categoryConfig = CATEGORIES.find((c) => c.id === wf.category);

            return (
              <motion.div
                key={wf.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ delay: index * 0.04, duration: 0.25 }}
                layout
              >
                <Card className={`relative overflow-hidden shadow-sm transition-all duration-300 hover:shadow-md card-glow ${
                  !wf.enabled ? 'opacity-60' : ''
                }`}>
                  {/* Category accent bar */}
                  <div
                    className="absolute top-0 left-0 w-1 h-full"
                    style={{
                      background: wf.category === 'booking' ? '#10B981'
                        : wf.category === 'reminder' ? '#F59E0B'
                        : wf.category === 'followup' ? '#14B8A6'
                        : '#8B5CF6'
                    }}
                  />

                  <CardContent className="p-4 pl-5">
                    {/* Workflow header */}
                    <div className="flex items-start gap-4">
                      {/* Trigger icon */}
                      <div
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: wf.category === 'booking' ? '#10B98115'
                            : wf.category === 'reminder' ? '#F59E0B15'
                            : wf.category === 'followup' ? '#14B8A615'
                            : '#8B5CF615'
                        }}
                      >
                        <TriggerIcon
                          className="size-5"
                          style={{
                            color: wf.category === 'booking' ? '#10B981'
                              : wf.category === 'reminder' ? '#F59E0B'
                              : wf.category === 'followup' ? '#14B8A6'
                              : '#8B5CF6'
                          }}
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h3 className="text-sm font-semibold truncate">{wf.name}</h3>
                          {wf.enabled ? (
                            <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 text-[10px] px-1.5 py-0 border-0">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              Paused
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono">
                            {wf.trigger}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{wf.description}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Zap className="size-3" />
                            {wf.runCount} runs
                          </span>
                          {wf.lastRun && (
                            <span className="flex items-center gap-1">
                              <Clock className="size-3" />
                              Last: {wf.lastRun}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Settings2 className="size-3" />
                            {wf.actions.length} action{wf.actions.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => duplicateWorkflow(wf)}
                        >
                          <Copy className="size-3" />
                          <span className="hidden sm:inline">Duplicate</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setExpandedWorkflow(isExpanded ? null : wf.id)}
                        >
                          <ChevronRight className={`size-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                        </Button>
                        <Switch
                          checked={wf.enabled}
                          onCheckedChange={() => toggleWorkflow(wf.id)}
                          className="data-[state=checked]:bg-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Action Steps (expanded) */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <Separator className="my-3" />
                          <div className="space-y-2 ml-14">
                            <p className="text-xs font-medium text-muted-foreground mb-2">ACTIONS</p>
                                                            {wf.actions.map((action, actionIdx) => {
                                  const ActionIcon = action.icon;
                                  return (
                                    <div key={action.id} className="flex items-center gap-3">
                                      {/* Step connector */}
                                      <div className="flex flex-col items-center gap-0.5">
                                        <div
                                          className="flex size-7 items-center justify-center rounded-lg border"
                                          style={{
                                            backgroundColor: `${action.color}10`,
                                            borderColor: `${action.color}30`,
                                          }}
                                        >
                                          <ActionIcon className="size-3.5" style={{ color: action.color }} />
                                        </div>
                                        {actionIdx < wf.actions.length - 1 && (
                                          <div className="w-px h-4 bg-border" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs font-medium">{action.label}</span>
                                          {action.configured ? (
                                            <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 text-[9px] px-1 py-0 border-0">
                                              <Check className="size-2.5 mr-0.5" />
                                              Configured
                                            </Badge>
                                          ) : (
                                            <Badge variant="outline" className="text-[9px] px-1 py-0 text-amber-600 border-amber-300 dark:text-amber-400 dark:border-amber-700">
                                              <Sparkles className="size-2.5 mr-0.5" />
                                              Setup needed
                                            </Badge>
                                          )}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground">{action.description}</p>
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 text-[10px] gap-1 shrink-0"
                                        onClick={() => toast.info(`Configure "${action.label}" coming soon!`)}
                                      >
                                        <Settings2 className="size-3" />
                                        Edit
                                      </Button>
                                    </div>
                                  );
                                })}
                            <Button
                              variant="outline"
                              size="sm"
                              className="mt-2 h-7 text-xs border-dashed gap-1 text-emerald-600 dark:text-emerald-400 hover:text-white hover:bg-emerald-500 hover:border-emerald-500 transition-all"
                              onClick={() => toast.info('Add action coming soon!')}
                            >
                              <Plus className="size-3" />
                              Add Action
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredWorkflows.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="flex size-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 mb-4 animate-float">
              <GitBranch className="size-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="text-base font-semibold">No workflows in this category</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-[280px]">
              Create a new workflow or browse templates to get started.
            </p>
            <Button
              className="mt-4 gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white"
              onClick={() => toast.info('Workflow builder coming soon!')}
            >
              <Plus className="size-4" />
              Create Workflow
            </Button>
          </motion.div>
        )}
      </div>

      {/* Available Actions Reference */}
      <Separator />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Sparkles className="size-5 text-emerald-600 dark:text-emerald-400" />
          Available Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { icon: Mail, label: 'Send Email', desc: 'Custom email with templates', color: '#10B981' },
            { icon: MessageSquare, label: 'Send SMS', desc: 'Text message notifications', color: '#EF4444' },
            { icon: Globe, label: 'Webhook', desc: 'POST to external URL', color: '#8B5CF6' },
            { icon: Timer, label: 'Delay', desc: 'Wait before next action', color: '#F59E0B' },
            { icon: Filter, label: 'Condition', desc: 'Branch on criteria', color: '#14B8A6' },
            { icon: ToggleLeft, label: 'Update Booking', desc: 'Modify booking status', color: '#6366F1' },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Card key={action.label} className="border-0 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group card-glow"
                onClick={() => toast.info(`${action.label} configuration coming soon!`)}
              >
                <CardContent className="p-4 flex items-center gap-3">
                  <div
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-110"
                    style={{ backgroundColor: `${action.color}15` }}
                  >
                    <Icon className="size-4" style={{ color: action.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{action.label}</p>
                    <p className="text-xs text-muted-foreground">{action.desc}</p>
                  </div>
                  <ArrowRight className="size-4 ml-auto text-muted-foreground/0 group-hover:text-emerald-500 transition-colors" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
