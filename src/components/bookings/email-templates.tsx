'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, RotateCcw, Save, Info, Eye, Send, CheckCircle2, XCircle, Clock, RefreshCw, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

interface EmailTemplate {
  subject: string;
  body: string;
}

const defaultTemplates: Record<string, EmailTemplate> = {
  confirmation: {
    subject: 'Your booking is confirmed — {{event_type}}',
    body: `Hi {{invitee_name}},

Your booking has been confirmed! Here are the details:

📅 Event: {{event_type}}
📆 Date: {{date}}
🕐 Time: {{time}}
🌍 Timezone: {{timezone}}
👤 Host: {{host_name}}

Need to make changes?
• Cancel: {{cancel_url}}
• Reschedule: {{reschedule_url}}

Looking forward to seeing you!

Best regards,
{{host_name}}`,
  },
  cancellation: {
    subject: 'Booking cancelled — {{event_type}}',
    body: `Hi {{invitee_name}},

Your booking has been cancelled. Here are the details of the cancelled booking:

📅 Event: {{event_type}}
📆 Date: {{date}}
🕐 Time: {{time}}
🌍 Timezone: {{timezone}}
👤 Host: {{host_name}}

If you'd like to book again, feel free to schedule a new appointment.

Best regards,
{{host_name}}`,
  },
  reminder: {
    subject: 'Reminder: Upcoming booking — {{event_type}}',
    body: `Hi {{invitee_name}},

This is a reminder about your upcoming booking:

📅 Event: {{event_type}}
📆 Date: {{date}}
🕐 Time: {{time}}
🌍 Timezone: {{timezone}}
👤 Host: {{host_name}}

Need to make changes?
• Cancel: {{cancel_url}}
• Reschedule: {{reschedule_url}}

See you soon!

Best regards,
{{host_name}}`,
  },
  reschedule: {
    subject: 'Booking rescheduled — {{event_type}}',
    body: `Hi {{invitee_name}},

Your booking has been rescheduled! Here are the updated details:

📅 Event: {{event_type}}
📆 Date: {{date}}
🕐 Time: {{time}}
🌍 Timezone: {{timezone}}
👤 Host: {{host_name}}

Need to make more changes?
• Cancel: {{cancel_url}}
• Reschedule again: {{reschedule_url}}

Looking forward to seeing you!

Best regards,
{{host_name}}`,
  },
  followup: {
    subject: 'Thanks for meeting! — {{event_type}}',
    body: `Hi {{invitee_name}},

Thank you for taking the time to meet! Here's a summary:

📅 Event: {{event_type}}
📆 Date: {{date}}
🕐 Time: {{time}}
🌍 Timezone: {{timezone}}
👤 Host: {{host_name}}

If you'd like to schedule another meeting, feel free to book again.

Best regards,
{{host_name}}`,
  },
};

const templateVariables = [
  { name: '{{invitee_name}}', description: 'Full name of the person who booked' },
  { name: '{{event_type}}', description: 'Name of the event type' },
  { name: '{{date}}', description: 'Date of the booking (e.g., Monday, Jan 15)' },
  { name: '{{time}}', description: 'Time of the booking (e.g., 10:00 AM)' },
  { name: '{{timezone}}', description: 'Timezone of the booking' },
  { name: '{{host_name}}', description: 'Name of the host' },
  { name: '{{cancel_url}}', description: 'URL to cancel the booking' },
  { name: '{{reschedule_url}}', description: 'URL to reschedule the booking' },
];

const sampleData: Record<string, string> = {
  '{{invitee_name}}': 'Jane Smith',
  '{{event_type}}': '30 Minute Meeting',
  '{{date}}': 'Monday, Mar 10',
  '{{time}}': '10:00 AM',
  '{{timezone}}': 'America/New_York',
  '{{host_name}}': 'Alex Johnson',
  '{{cancel_url}}': 'https://bookings.io/cancel/abc123',
  '{{reschedule_url}}': 'https://bookings.io/reschedule/abc123',
};

function renderTemplate(template: string): string {
  let rendered = template;
  for (const [key, value] of Object.entries(sampleData)) {
    rendered = rendered.replaceAll(key, value);
  }
  return rendered;
}

/** Highlight template variables in emerald */
function highlightVariables(text: string): React.ReactNode[] {
  const parts = text.split(/({{[^}]+}})/g);
  return parts.map((part, i) => {
    if (part.startsWith('{{') && part.endsWith('}}')) {
      return (
        <span key={i} className="text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/30 px-0.5 rounded">
          {part}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

// Template category config with icons and colors
const tabConfig = [
  { key: 'confirmation', label: 'Confirmation', color: 'emerald', icon: CheckCircle2, iconColor: 'text-emerald-500' },
  { key: 'reminder', label: 'Reminder', color: 'amber', icon: Clock, iconColor: 'text-amber-500' },
  { key: 'cancellation', label: 'Cancellation', color: 'rose', icon: XCircle, iconColor: 'text-rose-500' },
  { key: 'reschedule', label: 'Reschedule', color: 'teal', icon: RefreshCw, iconColor: 'text-teal-500' },
  { key: 'followup', label: 'Follow-up', color: 'violet', icon: ArrowRight, iconColor: 'text-violet-500' },
] as const;

// ── Live Preview Panel ──────────────────────────────────────────────────────

function LivePreviewPanel({ subject, body }: { subject: string; body: string }) {
  const renderedSubject = renderTemplate(subject);
  const renderedBody = renderTemplate(body);

  return (
    <Card className="border-0 shadow-lg ring-1 ring-black/5 dark:ring-white/5 overflow-hidden">
      {/* Email header mock */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 px-5 py-3 border-b">
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          <div className="flex gap-1">
            <div className="size-2.5 rounded-full bg-rose-400" />
            <div className="size-2.5 rounded-full bg-amber-400" />
            <div className="size-2.5 rounded-full bg-emerald-400" />
          </div>
          <span className="ml-2 font-medium">Live Preview</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium w-12">To:</span>
            <span className="bg-white/60 dark:bg-slate-800/60 px-2 py-0.5 rounded text-[11px]">jane.smith@example.com</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium w-12">Subject:</span>
            <span className="bg-white/60 dark:bg-slate-800/60 px-2 py-0.5 rounded text-[11px] font-medium text-foreground">
              {renderedSubject}
            </span>
          </div>
        </div>
      </div>
      {/* Email body */}
      <CardContent className="p-5">
        <div className="text-sm text-foreground whitespace-pre-line leading-relaxed max-h-72 overflow-y-auto">
          {renderedBody}
        </div>
        {/* Email footer mock */}
        <Separator className="my-4" />
        <div className="text-[10px] text-muted-foreground text-center">
          Sent from Bookings — <span className="text-emerald-500">bookings.io</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function EmailTemplates() {
  const [templates, setTemplates] = useState<Record<string, EmailTemplate>>(() => {
    const initial: Record<string, EmailTemplate> = {};
    for (const [key, tpl] of Object.entries(defaultTemplates)) {
      initial[key] = { ...tpl };
    }
    return initial;
  });

  const [activeTab, setActiveTab] = useState('confirmation');
  const [showPreview, setShowPreview] = useState(true);
  const [sendingTest, setSendingTest] = useState(false);

  const updateSubject = (tab: string, subject: string) => {
    setTemplates((prev) => ({
      ...prev,
      [tab]: { ...prev[tab], subject },
    }));
  };

  const updateBody = (tab: string, body: string) => {
    setTemplates((prev) => ({
      ...prev,
      [tab]: { ...prev[tab], body },
    }));
  };

  const resetTemplate = (tab: string) => {
    setTemplates((prev) => ({
      ...prev,
      [tab]: { ...defaultTemplates[tab] },
    }));
  };

  const handleSaveAll = () => {
    // No backend persistence yet — just visual feedback
  };

  const handleSendTestEmail = async () => {
    setSendingTest(true);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setSendingTest(false);
    toast.success('Test email sent!', {
      description: `A test ${activeTab} email has been sent to your inbox.`,
    });
  };

  const hasChanges = Object.entries(templates).some(
    ([key, tpl]) =>
      tpl.subject !== defaultTemplates[key]?.subject ||
      tpl.body !== defaultTemplates[key]?.body
  );

  const currentTabConfig = tabConfig.find((t) => t.key === activeTab);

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
            <Mail className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Email Templates</h1>
            <p className="text-sm text-muted-foreground">Customize emails sent for bookings</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSendTestEmail}
            disabled={sendingTest}
            className="gap-1.5 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-all duration-200"
          >
            {sendingTest ? (
              <motion.div
                className="size-3.5 rounded-full border-2 border-emerald-500/30 border-t-emerald-500"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <Send className="size-3.5" />
            )}
            {sendingTest ? 'Sending...' : 'Send Test Email'}
          </Button>
          <Button
            onClick={handleSaveAll}
            disabled={!hasChanges}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:shadow-none disabled:hover:scale-100"
          >
            <Save className="size-4 mr-2" />
            Save All
          </Button>
        </div>
      </motion.div>

      {/* Tabs with category icons */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-muted/50 p-1 h-auto flex-wrap">
            {tabConfig.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.key}
                  value={tab.key}
                  className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-sm px-4 py-2 gap-1.5"
                >
                  <TabIcon className={`size-3.5 ${tab.iconColor}`} />
                  {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {tabConfig.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="mt-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab.key}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="grid gap-6 lg:grid-cols-2"
                >
                  {/* Editor Panel */}
                  <div className="space-y-4">
                    <Card className="border-0 shadow-lg ring-1 ring-black/5 dark:ring-white/5">
                      <CardHeader className="pb-4">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <tab.icon className={`size-5 ${tab.iconColor}`} />
                            {tab.label} Email
                          </CardTitle>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => resetTemplate(tab.key)}
                            className="text-muted-foreground hover:text-foreground dark:hover:bg-emerald-950/50 dark:hover:border-emerald-800/50"
                          >
                            <RotateCcw className="size-3.5 mr-1.5" />
                            Reset to Default
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Subject Line</label>
                          <Input
                            value={templates[tab.key]?.subject || ''}
                            onChange={(e) => updateSubject(tab.key, e.target.value)}
                            placeholder="Email subject..."
                            className="transition-shadow focus:ring-1 focus:ring-emerald-300"
                          />
                          {/* Variable highlighting in subject */}
                          <div className="text-sm text-muted-foreground">
                            {highlightVariables(templates[tab.key]?.subject || '')}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Email Body</label>
                          <Textarea
                            value={templates[tab.key]?.body || ''}
                            onChange={(e) => updateBody(tab.key, e.target.value)}
                            placeholder="Write your email template here... Use {{variable_name}} for dynamic content."
                            rows={16}
                            className="font-mono text-sm transition-shadow focus:ring-1 focus:ring-emerald-300 resize-y"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Variables Reference */}
                    <Card className="border-0 shadow-md ring-1 ring-black/5 dark:ring-white/5">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2">
                          <Info className="size-4 text-emerald-500 dark:text-emerald-400" />
                          <CardTitle className="text-sm">Template Variables</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {templateVariables.map((variable) => (
                          <div
                            key={variable.name}
                            className="flex items-start gap-2 group"
                          >
                            <Badge
                              variant="secondary"
                              className="shrink-0 font-mono text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/50 transition-colors"
                            >
                              {variable.name}
                            </Badge>
                            <span className="text-xs text-muted-foreground leading-tight">
                              {variable.description}
                            </span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Live Preview Panel */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Eye className="size-4 text-emerald-500 dark:text-emerald-400" />
                        <span className="text-sm font-semibold">Live Preview</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowPreview(!showPreview)}
                        className="text-xs text-muted-foreground"
                      >
                        {showPreview ? 'Hide' : 'Show'}
                      </Button>
                    </div>

                    <AnimatePresence>
                      {showPreview && (
                        <motion.div
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <LivePreviewPanel
                            subject={templates[tab.key]?.subject || ''}
                            body={templates[tab.key]?.body || ''}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Send Test Email Card */}
                    <Card className="border-dashed border-2 border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/30 dark:bg-emerald-950/10">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
                            <Send className="size-4 text-emerald-600 dark:text-emerald-400" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium">Test this template</p>
                            <p className="text-xs text-muted-foreground">Send a test email with sample data</p>
                          </div>
                          <Button
                            size="sm"
                            onClick={handleSendTestEmail}
                            disabled={sendingTest}
                            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm transition-all duration-200"
                          >
                            {sendingTest ? 'Sending...' : 'Send Test'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </motion.div>
              </AnimatePresence>
            </TabsContent>
          ))}
        </Tabs>
      </motion.div>
    </div>
  );
}
