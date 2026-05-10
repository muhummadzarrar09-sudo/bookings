'use client';

import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar,
  Mail,
  Cloud,
  Video,
  MonitorSmartphone,
  Radio,
  Bell,
  MessageSquare,
  Zap,
  Webhook,
  Database,
  Building2,
  CreditCard,
  Wallet,
  Plug,
  Search,
  RefreshCw,
  AlertCircle,
  Unplug,
  CheckCircle2,
  Loader2,
  Settings2,
  Play,
  MoreHorizontal,
  Trash2,
  ArrowRight,
  ChevronDown,
  Shield,
  Clock,
  Activity,
  Link2,
  ExternalLink,
  Check,
  Copy,
  CircleDot,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAppStore } from '@/lib/store';
import {
  getIntegrations,
  connectIntegration,
  disconnectIntegration,
  updateIntegration,
  deleteIntegration,
  testIntegration,
  syncIntegration,
} from '@/lib/api';
import type { Integration, IntegrationLog, AppView } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

// ─── Types ───────────────────────────────────────────────────────────────────

type CategoryFilter = 'all' | 'calendar' | 'video' | 'notification' | 'automation' | 'crm' | 'payment';
type StatusFilter = 'all' | 'connected' | 'disconnected';

interface CatalogEntry {
  provider: string;
  name: string;
  description: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  category: Integration['category'];
  features: string[];
  scopes: string[];
  alwaysOn: boolean;
  comingSoon: boolean;
  navigateTo?: AppView;
}

// ─── Integration Catalog ─────────────────────────────────────────────────────

const INTEGRATION_CATALOG: CatalogEntry[] = [
  // Calendar
  {
    provider: 'google-calendar',
    name: 'Google Calendar',
    description: 'Sync events with your Google Calendar automatically and keep your schedule in perfect harmony.',
    icon: Calendar,
    iconBg: 'bg-red-50 dark:bg-red-950/40',
    iconColor: 'text-red-500',
    category: 'calendar',
    features: [
      'Two-way calendar sync',
      'Auto-create events from bookings',
      'Conflict detection',
      'Free/busy availability check',
    ],
    scopes: [
      'calendar.readonly',
      'calendar.events',
      'calendar.settings.readonly',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'outlook-calendar',
    name: 'Outlook Calendar',
    description: 'Connect your Microsoft Outlook calendar to sync booking events seamlessly.',
    icon: Mail,
    iconBg: 'bg-blue-50 dark:bg-blue-950/40',
    iconColor: 'text-blue-500',
    category: 'calendar',
    features: [
      'Two-way calendar sync',
      'Auto-accept meeting invites',
      'Free/busy lookup',
      'Timezone-aware scheduling',
    ],
    scopes: [
      'Calendars.Read',
      'Calendars.ReadWrite',
      'User.Read',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'apple-calendar',
    name: 'Apple Calendar',
    description: 'Sync with your iCloud and Apple Calendar to keep everything in one place.',
    icon: Cloud,
    iconBg: 'bg-slate-100 dark:bg-slate-800/60',
    iconColor: 'text-slate-600 dark:text-slate-300',
    category: 'calendar',
    features: [
      'One-way event export',
      'iCal subscription feed',
      'Automatic updates',
      'Cross-device sync',
    ],
    scopes: [
      'calendars.read',
      'calendars.write',
    ],
    alwaysOn: false,
    comingSoon: false,
  },

  // Video Conferencing
  {
    provider: 'zoom',
    name: 'Zoom',
    description: 'Automatically create Zoom meetings for bookings with one-click join links.',
    icon: Video,
    iconBg: 'bg-sky-50 dark:bg-sky-950/40',
    iconColor: 'text-sky-500',
    category: 'video',
    features: [
      'Auto-generate meeting links',
      'Custom meeting settings',
      'Recording auto-start',
      'Waiting room control',
    ],
    scopes: [
      'meeting:write',
      'meeting:read',
      'user:read',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'google-meet',
    name: 'Google Meet',
    description: 'Add Google Meet links to confirmed bookings for instant video calls.',
    icon: Video,
    iconBg: 'bg-green-50 dark:bg-green-950/40',
    iconColor: 'text-green-600',
    category: 'video',
    features: [
      'Auto-create Meet links',
      'Integration with Google Calendar',
      'One-click join from invite',
      'HD video & audio',
    ],
    scopes: [
      'calendar.events',
      'meetings.readwrite',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'microsoft-teams',
    name: 'Microsoft Teams',
    description: 'Create Teams meetings for your scheduled events with built-in collaboration.',
    icon: MonitorSmartphone,
    iconBg: 'bg-purple-50 dark:bg-purple-950/40',
    iconColor: 'text-purple-500',
    category: 'video',
    features: [
      'Auto-create Teams meetings',
      'Outlook integration',
      'Chat & file sharing',
      'Breakout room support',
    ],
    scopes: [
      'OnlineMeetings.ReadWrite',
      'Calendars.ReadWrite',
      'User.Read',
    ],
    alwaysOn: false,
    comingSoon: false,
  },

  // Notification
  {
    provider: 'slack',
    name: 'Slack',
    description: 'Get booking notifications in your Slack channels to stay informed in real-time.',
    icon: Radio,
    iconBg: 'bg-purple-50 dark:bg-purple-950/40',
    iconColor: 'text-purple-500',
    category: 'notification',
    features: [
      'Channel notifications',
      'Direct message alerts',
      'Rich booking previews',
      'Quick action buttons',
    ],
    scopes: [
      'channels:read',
      'chat:write',
      'users:read',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'email',
    name: 'Email Notifications',
    description: 'Built-in email confirmations and reminders — always on for you and your invitees.',
    icon: Bell,
    iconBg: 'bg-amber-50 dark:bg-amber-950/40',
    iconColor: 'text-amber-600',
    category: 'notification',
    features: [
      'Booking confirmations',
      'Reminder emails',
      'Cancellation notices',
      'Reschedule alerts',
    ],
    scopes: ['email.send', 'email.read'],
    alwaysOn: true,
    comingSoon: false,
  },
  {
    provider: 'sms',
    name: 'SMS Notifications',
    description: 'Send SMS reminders to you and your invitees for never-missed meetings.',
    icon: MessageSquare,
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    iconColor: 'text-emerald-500',
    category: 'notification',
    features: [
      'SMS reminders',
      'Booking confirmations',
      'Custom message templates',
      'International support',
    ],
    scopes: ['sms.send', 'sms.read'],
    alwaysOn: false,
    comingSoon: false,
  },

  // Automation
  {
    provider: 'zapier',
    name: 'Zapier',
    description: 'Connect Bookings to 5,000+ apps via Zapier automations — coming soon!',
    icon: Zap,
    iconBg: 'bg-orange-50 dark:bg-orange-950/40',
    iconColor: 'text-orange-500',
    category: 'automation',
    features: [
      'Connect 5,000+ apps',
      'Multi-step Zaps',
      'Custom triggers',
      'Filter & formatter',
    ],
    scopes: ['zapier:execute', 'zapier:read'],
    alwaysOn: false,
    comingSoon: true,
  },
  {
    provider: 'webhooks',
    name: 'Webhooks',
    description: 'Receive real-time HTTP callbacks for booking events to power your custom workflows.',
    icon: Webhook,
    iconBg: 'bg-teal-50 dark:bg-teal-950/40',
    iconColor: 'text-teal-600',
    category: 'automation',
    features: [
      'Real-time event callbacks',
      'Custom endpoint URLs',
      'Secret signing',
      'Event filtering',
    ],
    scopes: ['webhooks.manage'],
    alwaysOn: false,
    comingSoon: false,
    navigateTo: 'webhooks',
  },

  // CRM
  {
    provider: 'hubspot',
    name: 'HubSpot',
    description: 'Sync contacts and deals with HubSpot CRM to keep your sales pipeline updated.',
    icon: Database,
    iconBg: 'bg-orange-50 dark:bg-orange-950/40',
    iconColor: 'text-orange-500',
    category: 'crm',
    features: [
      'Auto-create contacts',
      'Deal pipeline sync',
      'Activity logging',
      'Custom field mapping',
    ],
    scopes: [
      'contacts.readwrite',
      'deals.readwrite',
      'owners.read',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'salesforce',
    name: 'Salesforce',
    description: 'Integrate with Salesforce CRM for enterprise-level contact management — coming soon!',
    icon: Building2,
    iconBg: 'bg-blue-50 dark:bg-blue-950/40',
    iconColor: 'text-blue-500',
    category: 'crm',
    features: [
      'Lead & contact sync',
      'Opportunity tracking',
      'Task creation',
      'Custom objects',
    ],
    scopes: ['api', 'refresh_token', 'openid'],
    alwaysOn: false,
    comingSoon: true,
  },

  // Payment
  {
    provider: 'stripe',
    name: 'Stripe',
    description: 'Accept payments for paid bookings via Stripe with secure checkout and invoicing.',
    icon: CreditCard,
    iconBg: 'bg-purple-50 dark:bg-purple-950/40',
    iconColor: 'text-purple-500',
    category: 'payment',
    features: [
      'Secure payment processing',
      'Auto-invoicing',
      'Refund management',
      'Multi-currency support',
    ],
    scopes: [
      'payments:write',
      'payments:read',
      'invoices:write',
    ],
    alwaysOn: false,
    comingSoon: false,
  },
  {
    provider: 'paypal',
    name: 'PayPal',
    description: 'Accept PayPal payments for bookings — coming soon!',
    icon: Wallet,
    iconBg: 'bg-blue-50 dark:bg-blue-950/40',
    iconColor: 'text-blue-500',
    category: 'payment',
    features: [
      'PayPal checkout',
      'Subscription billing',
      'Refund handling',
      'Multi-currency',
    ],
    scopes: ['payments.read', 'payments.write'],
    alwaysOn: false,
    comingSoon: true,
  },
];

// ─── Category Section Config ─────────────────────────────────────────────────

const CATEGORY_SECTIONS: {
  key: CategoryFilter;
  label: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}[] = [
  { key: 'calendar', label: 'Calendar', icon: Calendar, iconBg: 'bg-red-50 dark:bg-red-950/40', iconColor: 'text-red-500' },
  { key: 'video', label: 'Video', icon: Video, iconBg: 'bg-sky-50 dark:bg-sky-950/40', iconColor: 'text-sky-500' },
  { key: 'notification', label: 'Notification', icon: Bell, iconBg: 'bg-amber-50 dark:bg-amber-950/40', iconColor: 'text-amber-500' },
  { key: 'automation', label: 'Automation', icon: Zap, iconBg: 'bg-orange-50 dark:bg-orange-950/40', iconColor: 'text-orange-500' },
  { key: 'crm', label: 'CRM', icon: Database, iconBg: 'bg-orange-50 dark:bg-orange-950/40', iconColor: 'text-orange-500' },
  { key: 'payment', label: 'Payment', icon: CreditCard, iconBg: 'bg-purple-50 dark:bg-purple-950/40', iconColor: 'text-purple-500' },
];

// ─── Animation Variants ─────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0, 0, 0.2, 1] as const } },
};

const cardHover = {
  y: -3,
  boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
  transition: { duration: 0.2, ease: [0, 0, 0.2, 1] as const },
};

const ACCENT_GRADIENT_MAP: Record<string, string> = {
  emerald: 'bg-gradient-to-r from-emerald-400 to-emerald-500',
  sky: 'bg-gradient-to-r from-sky-400 to-sky-500',
  amber: 'bg-gradient-to-r from-amber-400 to-amber-500',
  purple: 'bg-gradient-to-r from-purple-400 to-purple-500',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

function formatFullDate(dateStr: string | null): string {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCatalogEntry(provider: string): CatalogEntry | undefined {
  return INTEGRATION_CATALOG.find((c) => c.provider === provider);
}

function getEffectiveStatus(
  catalog: CatalogEntry,
  integration: Integration | undefined
): 'connected' | 'disconnected' | 'error' | 'coming-soon' | 'always-on' {
  if (catalog.comingSoon) return 'coming-soon';
  if (catalog.alwaysOn) return 'always-on';
  if (!integration) return 'disconnected';
  return integration.status;
}

function parseConfig(config: string | null): Record<string, unknown> {
  if (!config) return {};
  try {
    return JSON.parse(config);
  } catch {
    return {};
  }
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function IntegrationsPanel() {
  const userId = useAppStore((s) => s.userId);
  const setView = useAppStore((s) => s.setView);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [activityLogOpen, setActivityLogOpen] = useState(false);

  // Dialog states
  const [connectDialogEntry, setConnectDialogEntry] = useState<CatalogEntry | null>(null);
  const [configureIntegration, setConfigureIntegration] = useState<Integration | null>(null);
  const [deleteDialogIntegration, setDeleteDialogIntegration] = useState<Integration | null>(null);
  const [disconnectDialogIntegration, setDisconnectDialogIntegration] = useState<Integration | null>(null);

  // Configure dialog local config state
  const [configForm, setConfigForm] = useState<Record<string, unknown>>({});
  const [syncEnabledLocal, setSyncEnabledLocal] = useState(true);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latency?: number } | null>(null);
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Fetch integrations
  const {
    data: integrations = [],
    isLoading,
  } = useQuery({
    queryKey: ['integrations', userId],
    queryFn: () => getIntegrations(userId!),
    enabled: !!userId,
  });

  // Build a map of provider -> integration
  const integrationMap = useMemo(() => {
    const map = new Map<string, Integration>();
    for (const integration of integrations) {
      map.set(integration.provider, integration);
    }
    return map;
  }, [integrations]);

  // Mutations
  const connectMutation = useMutation({
    mutationFn: (entry: CatalogEntry) => {
      if (!userId) throw new Error('You must be logged in'); // FIXED: V6-M13 — Guard against null userId
      return connectIntegration({
        userId,
        provider: entry.provider,
        name: entry.name,
        category: entry.category,
        scopes: entry.scopes.join(','),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations', userId] });
      toast({ title: 'Integration connected', description: 'Your integration has been connected successfully.' });
      setConnectDialogEntry(null);
    },
    onError: (err: Error) => {
      toast({ title: 'Connection failed', description: err.message, variant: 'destructive' });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (id: string) => {
      if (!userId) { throw new Error('Not authenticated') } // SEC: ISSUE-5
      return disconnectIntegration(id, userId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations', userId] });
      toast({ title: 'Integration disconnected', description: 'The integration has been disconnected.' });
      setDisconnectDialogIntegration(null);
      setConfigureIntegration(null);
    },
    onError: (err: Error) => {
      toast({ title: 'Disconnect failed', description: err.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => {
      if (!userId) { throw new Error('Not authenticated') } // SEC: ISSUE-5
      return deleteIntegration(id, userId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations', userId] });
      toast({ title: 'Integration deleted', description: 'The integration has been permanently removed.' });
      setDeleteDialogIntegration(null);
      setConfigureIntegration(null);
    },
    onError: (err: Error) => {
      toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateIntegration>[1] }) =>
      updateIntegration(id, { ...data, userId: userId || undefined }), // SEC: ISSUE-5
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations', userId] });
      toast({ title: 'Settings updated', description: 'Integration settings have been saved.' });
    },
    onError: (err: Error) => {
      toast({ title: 'Update failed', description: err.message, variant: 'destructive' });
    },
  });

  const testMutation = useMutation({
    mutationFn: (id: string) => testIntegration(id),
    onMutate: (id) => {
      setTestingId(id);
    },
    onSuccess: (result) => {
      setTestResult(result);
      if (result.success) {
        toast({ title: 'Test passed', description: result.message });
      } else {
        toast({ title: 'Test failed', description: result.message, variant: 'destructive' });
      }
    },
    onError: (err: Error) => {
      setTestResult({ success: false, message: err.message });
      toast({ title: 'Test error', description: err.message, variant: 'destructive' });
    },
    onSettled: () => {
      setTestingId(null);
    },
  });

  const syncMutation = useMutation({
    mutationFn: (id: string) => {
      if (!userId) { throw new Error('Not authenticated') } // SEC: ISSUE-5
      return syncIntegration(id, userId)
    },
    onMutate: (id) => {
      setSyncingId(id);
    },
    onSuccess: (result) => {
      setSyncResult({ success: result.success, message: result.message });
      queryClient.invalidateQueries({ queryKey: ['integrations', userId] });
      if (result.success) {
        toast({ title: 'Sync complete', description: result.message });
      } else {
        toast({ title: 'Sync failed', description: result.message, variant: 'destructive' });
      }
    },
    onError: (err: Error) => {
      setSyncResult({ success: false, message: err.message });
      toast({ title: 'Sync error', description: err.message, variant: 'destructive' });
    },
    onSettled: () => {
      setSyncingId(null);
    },
  });

  // ─── Derived data ──────────────────────────────────────────────────────

  const filteredCatalog = useMemo(() => {
    let catalog = INTEGRATION_CATALOG;

    if (categoryFilter !== 'all') {
      catalog = catalog.filter((c) => c.category === categoryFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      catalog = catalog.filter((c) => c.name.toLowerCase().includes(q));
    }

    if (statusFilter !== 'all') {
      catalog = catalog.filter((c) => {
        const status = getEffectiveStatus(c, integrationMap.get(c.provider));
        if (statusFilter === 'connected') {
          return status === 'connected' || status === 'always-on';
        }
        if (statusFilter === 'disconnected') {
          return status === 'disconnected' || status === 'error';
        }
        return true;
      });
    }

    return catalog;
  }, [categoryFilter, searchQuery, statusFilter, integrationMap]);

  // Stats
  const connectedCount = useMemo(
    () =>
      INTEGRATION_CATALOG.filter((c) => {
        const s = getEffectiveStatus(c, integrationMap.get(c.provider));
        return s === 'connected' || s === 'always-on';
      }).length,
    [integrationMap]
  );

  const availableCount = useMemo(
    () =>
      INTEGRATION_CATALOG.filter((c) => {
        if (c.alwaysOn) return false;
        const s = getEffectiveStatus(c, integrationMap.get(c.provider));
        return s === 'disconnected' || s === 'error';
      }).length,
    [integrationMap]
  );

  const lastSyncTime = useMemo(() => {
    const synced = integrations
      .filter((i) => i.lastSyncAt)
      .sort((a, b) => new Date(b.lastSyncAt!).getTime() - new Date(a.lastSyncAt!).getTime());
    return synced.length > 0 ? timeAgo(synced[0].lastSyncAt!) : 'Never';
  }, [integrations]);

  const activeCategories = useMemo(() => {
    const cats = new Set<string>();
    for (const i of integrations) {
      if (i.status === 'connected') cats.add(i.category);
    }
    return cats.size;
  }, [integrations]);

  // All activity logs from all integrations
  const allLogs = useMemo(() => {
    const logs: IntegrationLog[] = [];
    for (const i of integrations) {
      if (i.logs) {
        logs.push(...i.logs);
      }
    }
    logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return logs;
  }, [integrations]);

  // ─── Handlers ──────────────────────────────────────────────────────────

  const openConfigureDialog = useCallback((integration: Integration) => {
    setConfigureIntegration(integration);
    setConfigForm(parseConfig(integration.config));
    setSyncEnabledLocal(integration.syncEnabled);
    setTestResult(null);
    setSyncResult(null);
  }, []);

  const handleSaveConfig = useCallback(() => {
    if (!configureIntegration) return;
    updateMutation.mutate({
      id: configureIntegration.id,
      data: {
        syncEnabled: syncEnabledLocal,
        config: configForm,
      },
    });
  }, [configureIntegration, syncEnabledLocal, configForm, updateMutation]);

  const handleSyncToggle = useCallback(
    (integration: Integration, enabled: boolean) => {
      updateMutation.mutate({
        id: integration.id,
        data: { syncEnabled: enabled },
      });
    },
    [updateMutation]
  );

  const handleCardClick = useCallback(
    (entry: CatalogEntry) => {
      if (entry.navigateTo) {
        setView(entry.navigateTo);
        return;
      }
      const integration = integrationMap.get(entry.provider);
      const status = getEffectiveStatus(entry, integration);

      if (status === 'connected') {
        openConfigureDialog(integration!);
      } else if (status === 'disconnected') {
        setConnectDialogEntry(entry);
      } else if (status === 'error') {
        setConnectDialogEntry(entry);
      }
    },
    [integrationMap, openConfigureDialog, setView]
  );

  // ─── Render ────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="size-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-6xl space-y-8 pb-8"
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="space-y-1">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg shadow-emerald-500/25">
            <Plug className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Integrations</h1>
            <p className="text-sm text-muted-foreground">Connect your favorite tools to Bookings</p>
          </div>
        </div>
      </motion.div>

      {/* ── Stats Row ───────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          icon={Link2}
          label="Connected"
          value={connectedCount}
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          iconColor="text-emerald-600 dark:text-emerald-400"
          accent="emerald"
        />
        <StatsCard
          icon={CircleDot}
          label="Available"
          value={availableCount}
          iconBg="bg-sky-50 dark:bg-sky-950/40"
          iconColor="text-sky-600 dark:text-sky-400"
          accent="sky"
        />
        <StatsCard
          icon={RefreshCw}
          label="Last Sync"
          value={lastSyncTime}
          iconBg="bg-amber-50 dark:bg-amber-950/40"
          iconColor="text-amber-600 dark:text-amber-400"
          accent="amber"
          isText
        />
        <StatsCard
          icon={Activity}
          label="Active Categories"
          value={activeCategories}
          iconBg="bg-purple-50 dark:bg-purple-950/40"
          iconColor="text-purple-600 dark:text-purple-400"
          accent="purple"
        />
      </motion.div>

      {/* ── Search & Filter ─────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search integrations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 bg-background"
            />
          </div>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="w-[140px] h-10">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="connected">Connected</SelectItem>
                <SelectItem value="disconnected">Disconnected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-1.5 flex-wrap">
          <CategoryTab
            active={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            label="All"
          />
          {CATEGORY_SECTIONS.map((section) => (
            <CategoryTab
              key={section.key}
              active={categoryFilter === section.key}
              onClick={() => setCategoryFilter(section.key)}
              label={section.label}
              icon={section.icon}
            />
          ))}
        </div>
      </motion.div>

      {/* ── Integration Cards Grid ──────────────────────────────────────── */}
      {filteredCatalog.length === 0 ? (
        <motion.div variants={itemVariants} className="text-center py-16">
          <div className="flex size-16 mx-auto items-center justify-center rounded-2xl bg-muted/50 mb-4">
            <Search className="size-7 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-1">No integrations found</h3>
          <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredCatalog.map((entry) => {
            const integration = integrationMap.get(entry.provider);
            const status = getEffectiveStatus(entry, integration);
            return (
              <IntegrationCard
                key={entry.provider}
                catalog={entry}
                integration={integration}
                status={status}
                onCardClick={handleCardClick}
                onConfigure={() => openConfigureDialog(integration!)}
                onTest={() => testMutation.mutate(integration!.id)}
                onSync={() => syncMutation.mutate(integration!.id)}
                onDisconnect={() => setDisconnectDialogIntegration(integration!)}
                onDelete={() => setDeleteDialogIntegration(integration!)}
                onSyncToggle={(enabled) => handleSyncToggle(integration!, enabled)}
                isTesting={testingId === integration?.id}
                isSyncing={syncingId === integration?.id}
              />
            );
          })}
        </motion.div>
      )}

      {/* ── Activity Log ────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Collapsible open={activityLogOpen} onOpenChange={setActivityLogOpen}>
          <CollapsibleTrigger asChild>
            <button className="flex items-center gap-2 group w-full">
              <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/40">
                <Activity className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
              <Badge variant="secondary" className="text-xs">
                {allLogs.length}
              </Badge>
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Card className="mt-4 border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5">
              <CardContent className="p-0">
                {allLogs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="flex size-12 items-center justify-center rounded-xl bg-muted/50 mb-3">
                      <Activity className="size-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">No activity yet</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Integration activity will appear here
                    </p>
                  </div>
                ) : (
                  <ScrollArea className="max-h-96">
                    <div className="divide-y divide-border/50">
                      {allLogs.slice(0, 20).map((log) => (
                        <LogEntry key={log.id} log={log} />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* ── Connect Dialog ──────────────────────────────────────────────── */}
      <Dialog
        open={!!connectDialogEntry}
        onOpenChange={(open) => !open && setConnectDialogEntry(null)}
      >
        <DialogContent className="sm:max-w-md">
          {connectDialogEntry && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className={`flex size-12 items-center justify-center rounded-xl ${connectDialogEntry.iconBg}`}>
                    <connectDialogEntry.icon className={`size-6 ${connectDialogEntry.iconColor}`} />
                  </div>
                  <div>
                    <DialogTitle>{connectDialogEntry.name}</DialogTitle>
                    <DialogDescription>{connectDialogEntry.description}</DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <Separator />

              <div className="space-y-4">
                {/* Features */}
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                    Features enabled
                  </h4>
                  <ul className="space-y-1.5">
                    {connectDialogEntry.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="size-3.5 text-emerald-500 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Scopes / Permissions */}
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    <Shield className="size-3.5 text-sky-500" />
                    Permissions requested
                  </h4>
                  <ul className="space-y-1.5">
                    {connectDialogEntry.scopes.map((scope) => (
                      <li key={scope} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="size-3.5 text-sky-500 shrink-0" />
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{scope}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setConnectDialogEntry(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => connectMutation.mutate(connectDialogEntry)}
                  disabled={connectMutation.isPending}
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-600"
                >
                  {connectMutation.isPending ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <Plug className="size-4 mr-2" />
                      Connect {connectDialogEntry.name}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Configure Dialog ────────────────────────────────────────────── */}
      <Dialog
        open={!!configureIntegration}
        onOpenChange={(open) => {
          if (!open) {
            setConfigureIntegration(null);
            setTestResult(null);
            setSyncResult(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          {configureIntegration && (() => {
            const catalog = getCatalogEntry(configureIntegration.provider);
            if (!catalog) return null;
            const Icon = catalog.icon;
            return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className={`flex size-12 items-center justify-center rounded-xl ${catalog.iconBg}`}>
                      <Icon className={`size-6 ${catalog.iconColor}`} />
                    </div>
                    <div>
                      <DialogTitle>{catalog.name}</DialogTitle>
                      <DialogDescription>Configure your integration settings</DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <Separator />

                {/* Connection info */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <span className="text-xs text-muted-foreground">Connected since</span>
                    <p className="font-medium text-foreground mt-0.5">
                      {formatFullDate(configureIntegration.connectedAt)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <span className="text-xs text-muted-foreground">Last synced</span>
                    <p className="font-medium text-foreground mt-0.5">
                      {formatFullDate(configureIntegration.lastSyncAt)}
                    </p>
                  </div>
                </div>

                {/* Sync toggle */}
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">Auto-sync</p>
                    <p className="text-xs text-muted-foreground">
                      Automatically sync data with {catalog.name}
                    </p>
                  </div>
                  <Switch
                    checked={syncEnabledLocal}
                    onCheckedChange={setSyncEnabledLocal}
                  />
                </div>

                <Separator />

                {/* Category-specific config */}
                <ConfigFields
                  category={catalog.category}
                  config={configForm}
                  onChange={setConfigForm}
                />

                <Separator />

                {/* Test & Sync results */}
                {testResult && (
                  <div
                    className={`rounded-lg p-3 text-sm ${
                      testResult.success
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                        : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {testResult.success ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <AlertCircle className="size-4" />
                      )}
                      <span className="font-medium">{testResult.success ? 'Test Passed' : 'Test Failed'}</span>
                      {testResult.latency && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {testResult.latency}ms
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs opacity-80">{testResult.message}</p>
                  </div>
                )}

                {syncResult && (
                  <div
                    className={`rounded-lg p-3 text-sm ${
                      syncResult.success
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                        : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {syncResult.success ? (
                        <RefreshCw className="size-4" />
                      ) : (
                        <AlertCircle className="size-4" />
                      )}
                      <span className="font-medium">{syncResult.success ? 'Sync Complete' : 'Sync Failed'}</span>
                    </div>
                    <p className="mt-1 text-xs opacity-80">{syncResult.message}</p>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => testMutation.mutate(configureIntegration.id)}
                    disabled={testMutation.isPending}
                  >
                    {testMutation.isPending ? (
                      <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Play className="size-3.5 mr-1.5" />
                    )}
                    Test Connection
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => syncMutation.mutate(configureIntegration.id)}
                    disabled={syncMutation.isPending}
                  >
                    {syncMutation.isPending ? (
                      <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <RefreshCw className="size-3.5 mr-1.5" />
                    )}
                    Sync Now
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveConfig}
                    disabled={updateMutation.isPending}
                    className="ml-auto bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 hover:from-emerald-600 hover:to-teal-600"
                  >
                    {updateMutation.isPending ? (
                      <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5 mr-1.5" />
                    )}
                    Save Changes
                  </Button>
                </div>

                <Separator />

                {/* Disconnect */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  onClick={() => setDisconnectDialogIntegration(configureIntegration)}
                >
                  <Unplug className="size-3.5 mr-1.5" />
                  Disconnect {catalog.name}
                </Button>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ── Disconnect Confirmation ─────────────────────────────────────── */}
      <AlertDialog
        open={!!disconnectDialogIntegration}
        onOpenChange={(open) => !open && setDisconnectDialogIntegration(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Integration</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to disconnect{' '}
              <span className="font-semibold text-foreground">
                {disconnectDialogIntegration?.name}
              </span>
              ? This will stop all data synchronization and may affect your workflows.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => disconnectDialogIntegration && disconnectMutation.mutate(disconnectDialogIntegration.id)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {disconnectMutation.isPending ? (
                <Loader2 className="size-4 mr-2 animate-spin" />
              ) : (
                <Unplug className="size-4 mr-2" />
              )}
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Delete Confirmation ─────────────────────────────────────────── */}
      <AlertDialog
        open={!!deleteDialogIntegration}
        onOpenChange={(open) => !open && setDeleteDialogIntegration(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Integration</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-foreground">
                {deleteDialogIntegration?.name}
              </span>
              ? This action cannot be undone and all configuration data will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDialogIntegration && deleteMutation.mutate(deleteDialogIntegration.id)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="size-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="size-4 mr-2" />
              )}
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

// ─── Stats Card ──────────────────────────────────────────────────────────────

function StatsCard({
  icon: Icon,
  label,
  value,
  iconBg,
  iconColor,
  accent,
  isText,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  iconBg: string;
  iconColor: string;
  accent: string;
  isText?: boolean;
}) {
  return (
    <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5 overflow-hidden py-0 gap-0">
      <div className={`h-1 ${ACCENT_GRADIENT_MAP[accent] || 'bg-gradient-to-r from-slate-400 to-slate-500'}`} />
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className={`size-5 ${iconColor}`} />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`text-xl font-bold text-foreground ${isText ? 'text-base' : ''}`}>
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Category Tab ────────────────────────────────────────────────────────────

function CategoryTab({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ElementType;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
        active
          ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/20'
          : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      {icon && (() => { const Icon = icon; return <Icon className="size-3" />; })()}
      {label}
    </button>
  );
}

// ─── Integration Card ────────────────────────────────────────────────────────

function IntegrationCard({
  catalog,
  integration,
  status,
  onCardClick,
  onConfigure,
  onTest,
  onSync,
  onDisconnect,
  onDelete,
  onSyncToggle,
  isTesting,
  isSyncing,
}: {
  catalog: CatalogEntry;
  integration: Integration | undefined;
  status: 'connected' | 'disconnected' | 'error' | 'coming-soon' | 'always-on';
  onCardClick: (entry: CatalogEntry) => void;
  onConfigure: () => void;
  onTest: () => void;
  onSync: () => void;
  onDisconnect: () => void;
  onDelete: () => void;
  onSyncToggle: (enabled: boolean) => void;
  isTesting: boolean;
  isSyncing: boolean;
}) {
  const Icon = catalog.icon;
  const isConnected = status === 'connected';
  const isAlwaysOn = status === 'always-on';
  const isComingSoon = status === 'coming-soon';
  const isDisconnected = status === 'disconnected';
  const isError = status === 'error';
  const isWebhook = catalog.provider === 'webhooks';

  return (
    <motion.div whileHover={cardHover} className="h-full">
      <Card
        className={`group relative overflow-hidden border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5 py-0 gap-0 h-full flex flex-col cursor-pointer transition-shadow duration-200 ${
          (isConnected || isAlwaysOn)
            ? 'bg-gradient-to-br from-emerald-50/30 to-teal-50/30 dark:from-emerald-950/10 dark:to-teal-950/10'
            : ''
        }`}
        onClick={() => onCardClick(catalog)}
      >
        {/* Connected indicator bar */}
        {(isConnected || isAlwaysOn) && (
          <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-400 to-teal-400" />
        )}
        {isError && (
          <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-red-400 to-orange-400" />
        )}

        <CardHeader className="pb-2 pt-5 px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${catalog.iconBg}`}>
                  <Icon className={`size-5 ${catalog.iconColor}`} />
                </div>
                {/* Status dot on icon */}
                {(isConnected || isAlwaysOn) && (
                  <div className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white dark:border-slate-900 bg-emerald-500" />
                )}
                {isError && (
                  <div className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white dark:border-slate-900 bg-red-500" />
                )}
              </div>
              <div className="min-w-0">
                <CardTitle className="text-sm font-semibold leading-tight">{catalog.name}</CardTitle>
                <CardDescription className="mt-0.5 text-xs leading-snug line-clamp-2">
                  {catalog.description}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-5 pt-2 mt-auto">
          {/* Last synced for connected */}
          {(isConnected || isAlwaysOn) && integration && (
            <div className="flex items-center gap-1.5 mb-2 text-xs text-muted-foreground">
              <Clock className="size-3" />
              <span>Synced {timeAgo(integration.lastSyncAt)}</span>
            </div>
          )}

          {/* Sync toggle for connected */}
          {isConnected && integration && (
            <div className="flex items-center gap-2 mb-2" onClick={(e) => e.stopPropagation()}>
              <span className="text-xs text-muted-foreground">Sync</span>
              <Switch
                checked={integration.syncEnabled}
                onCheckedChange={(checked) => onSyncToggle(checked)}
                className="data-[state=checked]:bg-emerald-500"
              />
            </div>
          )}

          {/* Status + actions row */}
          <div className="flex items-center justify-between gap-2">
            {/* Status badge */}
            {isComingSoon ? (
              <Badge variant="secondary" className="text-xs font-medium">
                Coming Soon
              </Badge>
            ) : isAlwaysOn ? (
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
              >
                <span className="relative flex size-1.5 mr-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
                </span>
                Always on
              </Badge>
            ) : isConnected ? (
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
              >
                <span className="relative flex size-1.5 mr-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
                </span>
                Connected
              </Badge>
            ) : isError ? (
              <Badge
                variant="outline"
                className="border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400"
              >
                <span className="size-1.5 rounded-full bg-red-500 mr-1.5" />
                Connection Error
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                Not connected
              </span>
            )}

            {/* Actions */}
            <div onClick={(e) => e.stopPropagation()}>
              {isComingSoon ? (
                <Button variant="ghost" size="sm" disabled className="h-7 text-xs opacity-50">
                  <ExternalLink className="mr-1 size-3" />
                  Learn more
                </Button>
              ) : isAlwaysOn ? (
                <Switch checked disabled className="opacity-70 scale-90" />
              ) : isDisconnected ? (
                <Button
                  size="sm"
                  className="h-7 text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/20 hover:from-emerald-600 hover:to-teal-600"
                  onClick={() => onCardClick(catalog)}
                >
                  <Plug className="mr-1 size-3" />
                  Connect
                </Button>
              ) : isError ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
                  onClick={() => onCardClick(catalog)}
                >
                  <RefreshCw className="mr-1 size-3" />
                  Reconnect
                </Button>
              ) : isConnected ? (
                <div className="flex items-center gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={onConfigure}
                      >
                        <Settings2 className="size-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Configure</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={onTest}
                        disabled={isTesting}
                      >
                        {isTesting ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Play className="size-3.5" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Test Connection</TooltipContent>
                  </Tooltip>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                        <MoreHorizontal className="size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={onConfigure}>
                        <Settings2 className="size-4 mr-2" />
                        Configure
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={onSync} disabled={isSyncing}>
                        {isSyncing ? (
                          <Loader2 className="size-4 mr-2 animate-spin" />
                        ) : (
                          <RefreshCw className="size-4 mr-2" />
                        )}
                        Sync Now
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={onDisconnect} variant="destructive">
                        <Unplug className="size-4 mr-2" />
                        Disconnect
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={onDelete} variant="destructive">
                        <Trash2 className="size-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : null}
            </div>
          </div>

          {/* Webhooks: special link indicator */}
          {isWebhook && (
            <div className="mt-2 flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400">
              <ArrowRight className="size-3" />
              <span>Go to Webhooks page</span>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Automation Config ───────────────────────────────────────────────────────

function AutomationConfig({
  config,
  onChange,
}: {
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}) {
  const [copied, setCopied] = useState(false);
  const update = (key: string, value: unknown) => {
    onChange({ ...config, [key]: value });
  };

  const webhookUrl =
    (config.webhookUrl as string) || 'https://api.bookings.app/webhooks/wh_xK9mQ2pL';
  const eventTypes = (config.eventTypes as string[]) || [
    'booking.created',
    'booking.cancelled',
    'booking.rescheduled',
  ];

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available */
    }
  };

  const toggleEvent = (event: string) => {
    if (eventTypes.includes(event)) {
      update('eventTypes', eventTypes.filter((e) => e !== event));
    } else {
      update('eventTypes', [...eventTypes, event]);
    }
  };

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
        <Webhook className="size-3.5 text-teal-500" />
        Automation Settings
      </h4>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Webhook URL</label>
          <div className="flex items-center gap-2 mt-1">
            <Input readOnly value={webhookUrl} className="font-mono text-xs bg-muted/50" />
            <Button variant="outline" size="sm" className="shrink-0" onClick={handleCopy}>
              {copied ? (
                <Check className="size-3.5 text-emerald-500" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </Button>
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Event Types</label>
          <div className="mt-1.5 space-y-2">
            {['booking.created', 'booking.cancelled', 'booking.rescheduled'].map(
              (event) => (
                <label
                  key={event}
                  className="flex items-center gap-2 text-sm text-foreground cursor-pointer"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={eventTypes.includes(event)}
                    onClick={() => toggleEvent(event)}
                    className={`flex size-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      eventTypes.includes(event)
                        ? 'bg-teal-500 border-teal-500 text-white'
                        : 'border-muted-foreground/40 bg-background'
                    }`}
                  >
                    {eventTypes.includes(event) && <Check className="size-3" />}
                  </button>
                  <span className="font-mono text-xs">{event}</span>
                </label>
              )
            )}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-foreground">Auto-retry on failure</p>
            <p className="text-xs text-muted-foreground">
              Automatically retry failed webhook deliveries
            </p>
          </div>
          <Switch
            checked={(config.autoRetry as boolean) ?? true}
            onCheckedChange={(v) => update('autoRetry', v)}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Config Fields (category-specific) ───────────────────────────────────────

function ConfigFields({
  category,
  config,
  onChange,
}: {
  category: Integration['category'];
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}) {
  const update = (key: string, value: unknown) => {
    onChange({ ...config, [key]: value });
  };

  switch (category) {
    case 'calendar':
      return (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Calendar className="size-3.5 text-red-500" />
            Calendar Settings
          </h4>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Default Calendar</label>
              <Select
                value={(config.defaultCalendar as string) || 'primary'}
                onValueChange={(v) => update('defaultCalendar', v)}
              >
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="primary">Primary Calendar</SelectItem>
                  <SelectItem value="work">Work Calendar</SelectItem>
                  <SelectItem value="personal">Personal Calendar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Sync Direction</label>
              <Select
                value={(config.syncDirection as string) || 'two-way'}
                onValueChange={(v) => update('syncDirection', v)}
              >
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="two-way">Two-way Sync</SelectItem>
                  <SelectItem value="one-way-out">One-way (Bookings → Calendar)</SelectItem>
                  <SelectItem value="one-way-in">One-way (Calendar → Bookings)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Auto-accept events</p>
                <p className="text-xs text-muted-foreground">Automatically accept calendar invites</p>
              </div>
              <Switch
                checked={(config.autoAccept as boolean) ?? true}
                onCheckedChange={(v) => update('autoAccept', v)}
              />
            </div>
          </div>
        </div>
      );

    case 'video':
      return (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Video className="size-3.5 text-sky-500" />
            Meeting Settings
          </h4>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Default Meeting Duration</label>
              <Select
                value={(config.defaultDuration as string) || '30'}
                onValueChange={(v) => update('defaultDuration', v)}
              >
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Auto-start recording</p>
                <p className="text-xs text-muted-foreground">Start recording when meeting begins</p>
              </div>
              <Switch
                checked={(config.autoRecord as boolean) ?? false}
                onCheckedChange={(v) => update('autoRecord', v)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Waiting room</p>
                <p className="text-xs text-muted-foreground">Enable waiting room for participants</p>
              </div>
              <Switch
                checked={(config.waitingRoom as boolean) ?? true}
                onCheckedChange={(v) => update('waitingRoom', v)}
              />
            </div>
          </div>
        </div>
      );

    case 'notification':
      return (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Bell className="size-3.5 text-amber-500" />
            Notification Settings
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">New booking</p>
                <p className="text-xs text-muted-foreground">Notify when a booking is created</p>
              </div>
              <Switch
                checked={(config.notifyNewBooking as boolean) ?? true}
                onCheckedChange={(v) => update('notifyNewBooking', v)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Cancellation</p>
                <p className="text-xs text-muted-foreground">Notify when a booking is cancelled</p>
              </div>
              <Switch
                checked={(config.notifyCancellation as boolean) ?? true}
                onCheckedChange={(v) => update('notifyCancellation', v)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Reminders</p>
                <p className="text-xs text-muted-foreground">Send reminder before meeting</p>
              </div>
              <Switch
                checked={(config.notifyReminder as boolean) ?? true}
                onCheckedChange={(v) => update('notifyReminder', v)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Channel / Recipient</label>
              <Input
                className="mt-1"
                placeholder="#bookings-channel or email@example.com"
                value={(config.channel as string) || ''}
                onChange={(e) => update('channel', e.target.value)}
              />
            </div>
          </div>
        </div>
      );

    case 'crm':
      return (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Database className="size-3.5 text-orange-500" />
            CRM Settings
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Sync contacts</p>
                <p className="text-xs text-muted-foreground">Sync invitee contacts to CRM</p>
              </div>
              <Switch
                checked={(config.syncContacts as boolean) ?? true}
                onCheckedChange={(v) => update('syncContacts', v)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Auto-create contact</p>
                <p className="text-xs text-muted-foreground">Create CRM contact for new invitees</p>
              </div>
              <Switch
                checked={(config.autoCreateContact as boolean) ?? true}
                onCheckedChange={(v) => update('autoCreateContact', v)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Pipeline Stage</label>
              <Select
                value={(config.pipelineStage as string) || 'new'}
                onValueChange={(v) => update('pipelineStage', v)}
              >
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New Lead</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                  <SelectItem value="proposal">Proposal Sent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      );

    case 'payment':
      return (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <CreditCard className="size-3.5 text-purple-500" />
            Payment Settings
          </h4>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Currency</label>
              <Select
                value={(config.currency as string) || 'usd'}
                onValueChange={(v) => update('currency', v)}
              >
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="usd">USD ($)</SelectItem>
                  <SelectItem value="eur">EUR (€)</SelectItem>
                  <SelectItem value="gbp">GBP (£)</SelectItem>
                  <SelectItem value="cad">CAD (C$)</SelectItem>
                  <SelectItem value="aud">AUD (A$)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground">Auto-capture</p>
                <p className="text-xs text-muted-foreground">Automatically capture payments</p>
              </div>
              <Switch
                checked={(config.autoCapture as boolean) ?? true}
                onCheckedChange={(v) => update('autoCapture', v)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Invoice Prefix</label>
              <Input
                className="mt-1"
                placeholder="INV-"
                value={(config.invoicePrefix as string) || ''}
                onChange={(e) => update('invoicePrefix', e.target.value)}
              />
            </div>
          </div>
        </div>
      );

    case 'automation':
      return <AutomationConfig config={config} onChange={onChange} />;

    default:
      return (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Settings2 className="size-3.5 text-muted-foreground" />
            Settings
          </h4>
          <p className="text-xs text-muted-foreground">No additional configuration available.</p>
        </div>
      );
  }
}

// ─── Log Entry ───────────────────────────────────────────────────────────────

function LogEntry({ log }: { log: IntegrationLog }) {
  const iconMap: Record<string, React.ElementType> = {
    connected: Plug,
    synced: RefreshCw,
    error: AlertCircle,
    disconnected: Unplug,
    created: Plug,
    updated: RefreshCw,
    deleted: Trash2,
    tested: Play,
  };

  const statusStyles: Record<string, { iconColor: string; badgeClass: string; label: string }> = {
    success: {
      iconColor: 'text-emerald-500',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400',
      label: 'Success',
    },
    error: {
      iconColor: 'text-red-500',
      badgeClass: 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400',
      label: 'Error',
    },
    warning: {
      iconColor: 'text-amber-500',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400',
      label: 'Warning',
    },
  };

  const Icon = iconMap[log.action] || Activity;
  const style = statusStyles[log.status] || statusStyles.success;

  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/50">
        <Icon className={`size-4 ${style.iconColor}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground truncate">{log.message}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(log.createdAt)}</p>
      </div>
      <Badge variant="outline" className={`text-xs shrink-0 ${style.badgeClass}`}>
        {style.label}
      </Badge>
    </div>
  );
}
