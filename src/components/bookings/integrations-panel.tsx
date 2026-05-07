'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Mail,
  MessageSquare,
  MonitorSmartphone,
  Cloud,
  Video,
  Radio,
  Bell,
  Webhook,
  Zap,
  Copy,
  Check,
  ExternalLink,
  Plug,
  Sparkles,
  Clock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

// ─── Types ───────────────────────────────────────────────────────────────────

type ConnectionStatus = 'connected' | 'disconnected' | 'always-on' | 'coming-soon';

interface IntegrationCardData {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  status: ConnectionStatus;
  category: 'calendar' | 'video' | 'notification' | 'automation';
  connectedAt?: string;
}

// ─── Data ────────────────────────────────────────────────────────────────────

const initialIntegrations: IntegrationCardData[] = [
  // Calendar Connections
  {
    id: 'google-calendar',
    name: 'Google Calendar',
    description: 'Sync events with your Google Calendar automatically',
    icon: Calendar,
    iconBg: 'bg-red-50 dark:bg-red-950/40',
    iconColor: 'text-red-500',
    status: 'connected',
    category: 'calendar',
    connectedAt: '2 days ago',
  },
  {
    id: 'outlook-calendar',
    name: 'Outlook Calendar',
    description: 'Connect your Microsoft Outlook calendar',
    icon: Mail,
    iconBg: 'bg-blue-50 dark:bg-blue-950/40',
    iconColor: 'text-blue-500',
    status: 'disconnected',
    category: 'calendar',
  },
  {
    id: 'apple-calendar',
    name: 'Apple Calendar',
    description: 'Sync with your iCloud / Apple Calendar',
    icon: Cloud,
    iconBg: 'bg-slate-100 dark:bg-slate-800/60',
    iconColor: 'text-slate-600 dark:text-slate-300',
    status: 'disconnected',
    category: 'calendar',
  },

  // Video Conferencing
  {
    id: 'zoom',
    name: 'Zoom',
    description: 'Automatically create Zoom meetings for bookings',
    icon: Video,
    iconBg: 'bg-sky-50 dark:bg-sky-950/40',
    iconColor: 'text-sky-500',
    status: 'connected',
    category: 'video',
    connectedAt: '1 week ago',
  },
  {
    id: 'google-meet',
    name: 'Google Meet',
    description: 'Add Google Meet links to confirmed bookings',
    icon: Video,
    iconBg: 'bg-green-50 dark:bg-green-950/40',
    iconColor: 'text-green-600',
    status: 'disconnected',
    category: 'video',
  },
  {
    id: 'microsoft-teams',
    name: 'Microsoft Teams',
    description: 'Create Teams meetings for your scheduled events',
    icon: MonitorSmartphone,
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/40',
    iconColor: 'text-indigo-500',
    status: 'disconnected',
    category: 'video',
  },

  // Notification Apps
  {
    id: 'slack',
    name: 'Slack',
    description: 'Get booking notifications in your Slack channels',
    icon: Radio,
    iconBg: 'bg-purple-50 dark:bg-purple-950/40',
    iconColor: 'text-purple-500',
    status: 'disconnected',
    category: 'notification',
  },
  {
    id: 'email',
    name: 'Email',
    description: 'Built-in email confirmations and reminders',
    icon: Bell,
    iconBg: 'bg-amber-50 dark:bg-amber-950/40',
    iconColor: 'text-amber-600',
    status: 'always-on',
    category: 'notification',
    connectedAt: 'Always on',
  },
  {
    id: 'sms',
    name: 'SMS Notifications',
    description: 'Send SMS reminders to you and your invitees',
    icon: MessageSquare,
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    iconColor: 'text-emerald-500',
    status: 'disconnected',
    category: 'notification',
  },

  // Automation
  {
    id: 'zapier',
    name: 'Zapier',
    description: 'Connect Bookings to 5,000+ apps via Zapier',
    icon: Zap,
    iconBg: 'bg-orange-50 dark:bg-orange-950/40',
    iconColor: 'text-orange-500',
    status: 'coming-soon',
    category: 'automation',
  },
  {
    id: 'webhooks',
    name: 'Webhooks',
    description: 'Receive real-time HTTP callbacks for booking events',
    icon: Webhook,
    iconBg: 'bg-teal-50 dark:bg-teal-950/40',
    iconColor: 'text-teal-600',
    status: 'connected',
    category: 'automation',
    connectedAt: '5 days ago',
  },
];

// ─── Section config (with icons) ─────────────────────────────────────────────

const sections: { key: IntegrationCardData['category']; title: string; description: string; icon: React.ElementType; iconBg: string; iconColor: string }[] = [
  {
    key: 'calendar',
    title: 'Calendar Connections',
    description: 'Sync your bookings with your favorite calendar apps',
    icon: Calendar,
    iconBg: 'bg-red-50 dark:bg-red-950/40',
    iconColor: 'text-red-500',
  },
  {
    key: 'video',
    title: 'Video Conferencing',
    description: 'Auto-generate meeting links for confirmed bookings',
    icon: Video,
    iconBg: 'bg-sky-50 dark:bg-sky-950/40',
    iconColor: 'text-sky-500',
  },
  {
    key: 'notification',
    title: 'Notification Apps',
    description: 'Stay informed with real-time booking notifications',
    icon: Bell,
    iconBg: 'bg-amber-50 dark:bg-amber-950/40',
    iconColor: 'text-amber-500',
  },
  {
    key: 'automation',
    title: 'Automation',
    description: 'Supercharge your workflow with integrations and webhooks',
    icon: Zap,
    iconBg: 'bg-orange-50 dark:bg-orange-950/40',
    iconColor: 'text-orange-500',
  },
];

// ─── Animation variants ─────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0, 0, 0.2, 1] as const } },
};

// ─── Component ───────────────────────────────────────────────────────────────

export function IntegrationsPanel() {
  const [integrations, setIntegrations] = useState<IntegrationCardData[]>(initialIntegrations);
  const [webhookUrl] = useState('https://api.bookings.io/webhooks/wh_3f8a2b9c1d');
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Recently connected integrations
  const recentlyConnected = useMemo(
    () => integrations.filter((i) => i.status === 'connected' && i.connectedAt).slice(0, 3),
    [integrations],
  );

  const toggleConnection = (id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'connected' ? 'disconnected' : 'connected',
              connectedAt: item.status === 'disconnected' ? 'Just now' : undefined,
            }
          : item
      )
    );
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // silently fail
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="mx-auto max-w-5xl space-y-10 pb-8"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="space-y-1">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
            <Plug className="size-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Integrations</h1>
            <p className="text-sm text-muted-foreground">Connect your favorite tools to Bookings</p>
          </div>
        </div>
      </motion.div>

      {/* ── Recently Connected ──────────────────────────────────────────────── */}
      {recentlyConnected.length > 0 && (
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/40">
              <Sparkles className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Recently Connected</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentlyConnected.map((integration) => {
              const Icon = integration.icon;
              return (
                <motion.div
                  key={integration.id}
                  whileHover={{ y: -2, scale: 1.01 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/20 dark:to-teal-950/20 shadow-sm hover:shadow-md transition-shadow duration-200 py-0 gap-0">
                    <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-400 to-teal-400" />
                    <CardHeader className="pb-2 pt-5 px-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${integration.iconBg}`}>
                            <Icon className={`size-5 ${integration.iconColor}`} />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-sm font-semibold leading-tight">{integration.name}</CardTitle>
                            <CardDescription className="mt-0.5 text-xs leading-snug line-clamp-1">
                              {integration.description}
                            </CardDescription>
                          </div>
                        </div>
                        {/* Green status dot */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="relative flex size-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full size-2.5 bg-emerald-500" />
                          </span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-5 pt-2">
                      <div className="flex items-center gap-2">
                        <Clock className="size-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Connected {integration.connectedAt}</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Sections */}
      {sections.map((section) => {
        const SectionIcon = section.icon;
        const sectionItems = integrations.filter((i) => i.category === section.key);
        return (
          <motion.div key={section.key} variants={itemVariants} className="space-y-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <div className={`flex size-6 items-center justify-center rounded-md ${section.iconBg}`}>
                  <SectionIcon className={`size-3.5 ${section.iconColor}`} />
                </div>
                <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
              </div>
              <p className="text-sm text-muted-foreground ml-8">{section.description}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sectionItems.map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  onToggle={toggleConnection}
                  webhookUrl={webhookUrl}
                  copiedWebhook={copiedWebhook}
                  onCopyWebhook={handleCopyWebhook}
                />
              ))}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

// ─── Integration Card ────────────────────────────────────────────────────────

interface IntegrationCardProps {
  integration: IntegrationCardData;
  onToggle: (id: string) => void;
  webhookUrl: string;
  copiedWebhook: boolean;
  onCopyWebhook: () => void;
}

function IntegrationCard({
  integration,
  onToggle,
  webhookUrl,
  copiedWebhook,
  onCopyWebhook,
}: IntegrationCardProps) {
  const { id, name, description, icon: Icon, iconBg, iconColor, status } = integration;
  const isConnected = status === 'connected';
  const isAlwaysOn = status === 'always-on';
  const isComingSoon = status === 'coming-soon';
  const isDisconnected = status === 'disconnected';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] as const }}
    >
      <Card className="group relative overflow-hidden transition-shadow duration-200 hover:shadow-md py-0 gap-0">
        {/* Connected indicator bar */}
        {(isConnected || isAlwaysOn) && (
          <div className="absolute inset-x-0 top-0 h-[3px] bg-emerald-500" />
        )}

        <CardHeader className="pb-2 pt-5 px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
                  <Icon className={`size-5 ${iconColor}`} />
                </div>
                {/* Connection status dot on icon */}
                <div
                  className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white dark:border-slate-900 ${
                    isConnected || isAlwaysOn
                      ? 'bg-emerald-500'
                      : isDisconnected
                        ? 'bg-slate-300 dark:bg-slate-600'
                        : ''
                  }`}
                />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-sm font-semibold leading-tight">{name}</CardTitle>
                <CardDescription className="mt-0.5 text-xs leading-snug line-clamp-2">
                  {description}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-5 pt-2">
          {/* Webhooks special: URL input */}
          {id === 'webhooks' && isConnected && (
            <div className="mb-3 space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Webhook URL</label>
              <div className="flex items-center gap-1.5">
                <Input
                  readOnly
                  value={webhookUrl}
                  className="h-8 text-xs bg-muted/50 border-dashed font-mono"
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 shrink-0 px-2.5"
                  onClick={onCopyWebhook}
                >
                  {copiedWebhook ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Status / Action */}
          <div className="flex items-center justify-between">
            {isComingSoon ? (
              <Badge variant="secondary" className="text-xs font-medium">
                Coming Soon
              </Badge>
            ) : isAlwaysOn ? (
              <div className="flex items-center gap-2">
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
              </div>
            ) : isConnected ? (
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
              >
                <span className="size-1.5 rounded-full bg-emerald-500 mr-1.5" />
                Connected
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                Not connected
              </span>
            )}

            {/* Action control */}
            {isComingSoon ? (
              <Button variant="ghost" size="sm" disabled className="h-7 text-xs opacity-50">
                <ExternalLink className="mr-1 size-3" />
                Learn more
              </Button>
            ) : isAlwaysOn ? (
              <Switch checked disabled className="opacity-70" />
            ) : (
              <div className="relative">
                {isDisconnected && (
                  <span className="absolute inset-0 rounded-full animate-ping bg-emerald-400/30" />
                )}
                <Switch
                  checked={isConnected}
                  onCheckedChange={() => onToggle(id)}
                  className={`relative ${isDisconnected ? 'data-[state=unchecked]:bg-slate-200 dark:data-[state=unchecked]:bg-slate-700' : ''} data-[state=checked]:bg-emerald-500`}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
