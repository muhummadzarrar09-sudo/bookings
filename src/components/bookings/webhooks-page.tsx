'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Globe,
  Plus,
  Copy,
  Check,
  Trash2,
  Pencil,
  Eye,
  EyeOff,
  Zap,
  Activity,
  Clock,
  Webhook,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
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
import { useAppStore } from '@/lib/store';
import { getWebhooks, createWebhook, updateWebhook, deleteWebhook } from '@/lib/api';
import type { WebhookEndpoint } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const AVAILABLE_EVENTS = [
  'booking.created',
  'booking.cancelled',
  'booking.rescheduled',
] as const;

function generateSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = 'whk_';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function WebhooksPage() {
  const { userId } = useAppStore();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<WebhookEndpoint | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [formUrl, setFormUrl] = useState('');
  const [formEvents, setFormEvents] = useState<string[]>(['booking.created']);
  const [formSecret, setFormSecret] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [showSecret, setShowSecret] = useState<Record<string, boolean>>({});
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  // Queries & Mutations
  const { data: webhooks = [], isLoading } = useQuery({
    queryKey: ['webhooks', userId],
    queryFn: () => getWebhooks(userId!),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: createWebhook,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks', userId] });
      setDialogOpen(false);
      resetForm();
      toast({ title: 'Webhook endpoint created', description: 'Your endpoint is ready to receive events.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to create webhook endpoint.', variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateWebhook>[1] }) =>
      updateWebhook(id, { ...data, userId: userId || undefined }), // SEC: ISSUE-5
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks', userId] });
      setDialogOpen(false);
      setEditingWebhook(null);
      resetForm();
      toast({ title: 'Webhook endpoint updated', description: 'Your changes have been saved.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to update webhook endpoint.', variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!userId) { throw new Error('Not authenticated') } // SEC: ISSUE-5
      return deleteWebhook(id, userId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks', userId] });
      setDeleteId(null);
      toast({ title: 'Webhook endpoint deleted', description: 'The endpoint has been removed.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to delete webhook endpoint.', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormUrl('');
    setFormEvents(['booking.created']);
    setFormSecret('');
    setFormActive(true);
  };

  const openCreateDialog = () => {
    resetForm();
    setFormSecret(generateSecret());
    setEditingWebhook(null);
    setDialogOpen(true);
  };

  const openEditDialog = (webhook: WebhookEndpoint) => {
    setEditingWebhook(webhook);
    setFormUrl(webhook.url);
    setFormEvents(webhook.events.split(','));
    setFormSecret(webhook.secret ?? '');
    setFormActive(webhook.active);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formUrl.trim()) return;

    const eventsStr = formEvents.join(',');

    if (editingWebhook) {
      updateMutation.mutate({
        id: editingWebhook.id,
        data: {
          url: formUrl,
          events: eventsStr,
          secret: formSecret || undefined,
          active: formActive,
        },
      });
    } else {
      if (!userId) { // FIXED: V6-M13 — Guard against null userId before webhook create
        toast({ title: 'Error', description: 'You must be logged in to create a webhook', variant: 'destructive' });
        return;
      }
      createMutation.mutate({
        userId,
        url: formUrl,
        events: eventsStr,
        secret: formSecret || undefined,
        active: formActive,
      });
    }
  };

  const toggleEvent = (event: string) => {
    setFormEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch {
      // silently fail
    }
  };

  const toggleSecretVisibility = (id: string) => {
    setShowSecret((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Stats
  const activeEndpoints = webhooks.filter((w) => w.active).length;
  const allEvents = new Set(webhooks.flatMap((w) => w.events.split(',')));
  const lastTriggered = webhooks
    .filter((w) => w.lastTriggered)
    .sort((a, b) => new Date(b.lastTriggered!).getTime() - new Date(a.lastTriggered!).getTime())[0]?.lastTriggered ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/20">
            <Globe className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Webhooks</h1>
            <p className="text-sm text-muted-foreground">Receive real-time notifications</p>
          </div>
        </div>
        <Button
          onClick={openCreateDialog}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Plus className="size-4 mr-2" />
          Add Endpoint
        </Button>
      </motion.div>

      {/* Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5 card-glow">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/50">
              <Activity className="size-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{activeEndpoints}</p>
              <p className="text-xs text-muted-foreground">Active Endpoints</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5 card-glow">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-950/50">
              <Zap className="size-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{allEvents.size}</p>
              <p className="text-xs text-muted-foreground">Events Tracked</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5 card-glow">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/50">
              <Clock className="size-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-semibold">{formatDate(lastTriggered)}</p>
              <p className="text-xs text-muted-foreground">Last Triggered</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Webhook Endpoints List */}
      {isLoading ? (
        <div className="grid gap-4">
          {[1, 2].map((i) => (
            <Card key={i} className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5">
              <CardContent className="p-6">
                <div className="skeleton-shimmer h-6 w-3/4 rounded mb-3" />
                <div className="skeleton-shimmer h-4 w-1/2 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : webhooks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5">
            <CardContent className="p-12 flex flex-col items-center text-center">
              <div className="animate-float">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-950/50 dark:to-teal-950/50 mb-4">
                  <Webhook className="size-8 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
              <h3 className="text-lg font-semibold mb-1">No webhook endpoints</h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-sm">
                Create a webhook endpoint to receive real-time notifications when bookings are created, cancelled, or rescheduled.
              </p>
              <Button
                onClick={openCreateDialog}
                className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25"
              >
                <Plus className="size-4 mr-2" />
                Add Your First Endpoint
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="grid gap-4">
          <AnimatePresence>
            {webhooks.map((webhook, index) => (
              <motion.div
                key={webhook.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5 card-glow hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
                  {/* Gradient top accent */}
                  <div className="h-1 bg-gradient-to-r from-emerald-400 to-teal-400" />
                  <CardContent className="p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                      {/* Main info */}
                      <div className="flex-1 min-w-0 space-y-3">
                        {/* URL row */}
                        <div className="flex items-center gap-2">
                          <div className="flex size-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                            <Globe className="size-4 text-slate-600 dark:text-slate-400" />
                          </div>
                          <code className="text-sm font-mono truncate bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded text-slate-700 dark:text-slate-300">
                            {webhook.url}
                          </code>
                          <button
                            onClick={() => handleCopyUrl(webhook.url)}
                            className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-foreground transition-colors"
                          >
                            {copiedUrl === webhook.url ? (
                              <Check className="size-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Events */}
                        <div className="flex flex-wrap gap-1.5">
                          {webhook.events.split(',').map((event) => {
                            const eventColors: Record<string, string> = {
                              'booking.created': 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/50',
                              'booking.cancelled': 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/50',
                              'booking.rescheduled': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/50',
                            };
                            return (
                              <Badge
                                key={event}
                                variant="outline"
                                className={`text-[10px] font-medium ${eventColors[event] ?? 'bg-slate-50 text-slate-700 border-slate-200'}`}
                              >
                                {event}
                              </Badge>
                            );
                          })}
                        </div>

                        {/* Meta row */}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            Last triggered: {formatDate(webhook.lastTriggered)}
                          </span>
                          {webhook.secret && (
                            <span className="flex items-center gap-1">
                              <span className="font-mono">
                                {showSecret[webhook.id]
                                  ? webhook.secret
                                  : '••••••••••••••••'}
                              </span>
                              <button
                                onClick={() => toggleSecretVisibility(webhook.id)}
                                className="rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                {showSecret[webhook.id] ? (
                                  <EyeOff className="size-3" />
                                ) : (
                                  <Eye className="size-3" />
                                )}
                              </button>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-3 shrink-0">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={webhook.active}
                            onCheckedChange={(checked) =>
                              updateMutation.mutate({
                                id: webhook.id,
                                data: { active: checked },
                              })
                            }
                          />
                          <span className="text-xs text-muted-foreground">
                            {webhook.active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-8 dark:hover:bg-emerald-950/50 dark:hover:border-emerald-800/50"
                            onClick={() => openEditDialog(webhook)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 dark:hover:border-rose-800/50"
                            onClick={() => setDeleteId(webhook.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        if (!open) {
          setDialogOpen(false);
          setEditingWebhook(null);
          resetForm();
        }
      }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500">
                {editingWebhook ? (
                  <Pencil className="size-4 text-white" />
                ) : (
                  <Plus className="size-4 text-white" />
                )}
              </div>
              {editingWebhook ? 'Edit Endpoint' : 'Add Endpoint'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* URL */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Endpoint URL</label>
              <Input
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://example.com/webhooks/bookings"
                className="transition-shadow focus:ring-1 focus:ring-emerald-300"
              />
            </div>

            {/* Events */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Events</label>
              <div className="space-y-2">
                {AVAILABLE_EVENTS.map((event) => (
                  <div key={event} className="flex items-center gap-2">
                    <Checkbox
                      id={`event-${event}`}
                      checked={formEvents.includes(event)}
                      onCheckedChange={() => toggleEvent(event)}
                    />
                    <label
                      htmlFor={`event-${event}`}
                      className="text-sm cursor-pointer"
                    >
                      {event}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Secret */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Signing Secret</label>
              <div className="flex gap-2">
                <Input
                  value={formSecret}
                  onChange={(e) => setFormSecret(e.target.value)}
                  placeholder="Auto-generated secret"
                  className="font-mono text-sm transition-shadow focus:ring-1 focus:ring-emerald-300"
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  onClick={() => setFormSecret(generateSecret())}
                >
                  <RefreshCw className="size-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Used to verify that webhook payloads are from Bookings.
              </p>
            </div>

            {/* Active toggle */}
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium">Active</label>
                <p className="text-xs text-muted-foreground">Enable this endpoint to receive events</p>
              </div>
              <Switch checked={formActive} onCheckedChange={setFormActive} />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                setEditingWebhook(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!formUrl.trim() || formEvents.length === 0}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25"
            >
              {editingWebhook ? 'Save Changes' : 'Create Endpoint'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-rose-500" />
              Delete Webhook Endpoint
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This endpoint will stop receiving events immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteId) deleteMutation.mutate(deleteId);
              }}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
