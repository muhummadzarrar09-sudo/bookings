'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Calendar } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { seedDatabase } from '@/lib/api';
import { BookingsSidebar } from '@/components/bookings/sidebar';
import { BookingsDashboard } from '@/components/bookings/dashboard';
import { EventTypesList } from '@/components/bookings/event-types-list';
import { EventTypeEditor } from '@/components/bookings/event-type-editor';
import { AvailabilityEditor } from '@/components/bookings/availability-editor';
import BookingsList from '@/components/bookings/bookings-list';
import BookingDetail from '@/components/bookings/booking-detail';
import BookingPage from '@/components/bookings/booking-page';
import BookingConfirmation from '@/components/bookings/booking-confirmation';
import { Settings } from '@/components/bookings/settings';
import { IntegrationsPanel } from '@/components/bookings/integrations-panel';
import { AnalyticsDashboard } from '@/components/bookings/analytics-dashboard';
import { NotificationsPage } from '@/components/bookings/notifications-page';
import { TeamMembers } from '@/components/bookings/team-members';
import { ScheduleOverrides } from '@/components/bookings/schedule-overrides';
import { AIChat } from '@/components/bookings/ai-chat';
import { BrandingPage } from '@/components/bookings/branding-page';
import { QuestionsManager } from '@/components/bookings/questions-manager';
import { EmailTemplates } from '@/components/bookings/email-templates';
import { WebhooksPage } from '@/components/bookings/webhooks-page';
import { WorkflowsPage } from '@/components/bookings/workflows-page';
import { OnboardingWizard } from '@/components/bookings/onboarding-wizard';
import { CommandPalette } from '@/components/bookings/command-palette';
import { KeyboardShortcuts } from '@/components/bookings/keyboard-shortcuts';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { currentView, userId, setUserId, setView, onboardingCompleted, mobileMenuOpen, setMobileMenuOpen } = useAppStore();

  // Seed the database on first load
  const { data: seedData } = useQuery({
    queryKey: ['seed'],
    queryFn: seedDatabase,
    staleTime: Infinity,
    retry: 2,
  });

  // Set the user ID from seed data
  useEffect(() => {
    if (seedData?.id && !userId) {
      setUserId(seedData.id);
    }
  }, [seedData, userId, setUserId]);

  // On first load, navigate to dashboard
  useEffect(() => {
    if (userId && currentView === 'landing') {
      setView('dashboard');
    }
  }, [userId, currentView, setView]);

  // Show onboarding for first-time users
  if (userId && !onboardingCompleted) {
    return <OnboardingWizard />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
      case 'landing':
        return <BookingsDashboard />;
      case 'event-types':
        return <EventTypesList />;
      case 'event-type-editor':
        return <EventTypeEditor />;
      case 'availability':
        return userId ? <AvailabilityEditor userId={userId} /> : null;
      case 'analytics':
        return <AnalyticsDashboard />;
      case 'integrations':
        return <IntegrationsPanel />;
      case 'team':
        return <TeamMembers />;
      case 'notifications':
        return <NotificationsPage />;
      case 'bookings':
        return <BookingsList />;
      case 'booking-detail':
        return <BookingDetail />;
      case 'booking-page':
        return <BookingPage />;
      case 'booking-confirmation':
        return <BookingConfirmation />;
      case 'schedule-overrides':
        return <ScheduleOverrides />;
      case 'branding':
        return <BrandingPage />;
      case 'questions':
        return <QuestionsManager />;
      case 'email-templates':
        return <EmailTemplates />;
      case 'webhooks':
        return <WebhooksPage />;
      case 'workflows':
        return <WorkflowsPage />;
      case 'settings':
        return userId ? <Settings userId={userId} /> : null;
      default:
        return <BookingsDashboard />;
    }
  };

  // Booking page and confirmation are full-screen views without sidebar
  const isFullPageView = currentView === 'booking-page' || currentView === 'booking-confirmation';

  if (isFullPageView) {
    return (
      <>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className="min-h-screen"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
        <CommandPalette />
        <KeyboardShortcuts />
        <AIChat />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop sidebar - hidden on mobile */}
      <div className="hidden md:flex overflow-visible">
        <BookingsSidebar />
      </div>

      {/* Mobile sidebar drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-[280px] p-0 bg-slate-900 dark:bg-slate-950 border-none">
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          <BookingsSidebar />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <main className="flex-1 min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-border/50 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600">
              <Calendar className="size-4 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight">Bookings</span>
          </div>
        </div>
        <ScrollArea className="h-[calc(100vh-56px)] md:h-screen">
          <div className="p-4 md:p-6 lg:p-8 pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentView}
                initial={{ opacity: 0, scale: 0.98, filter: 'blur(4px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 0.98, filter: 'blur(4px)' }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              >
                {renderView()}
              </motion.div>
            </AnimatePresence>
          </div>
        </ScrollArea>
      </main>
      <CommandPalette />
      <KeyboardShortcuts />
      <AIChat />
    </div>
  );
}
