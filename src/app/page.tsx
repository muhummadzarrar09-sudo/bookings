'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { seedDatabase } from '@/lib/api';
import { BookifySidebar } from '@/components/bookify/sidebar';
import { BookifyDashboard } from '@/components/bookify/dashboard';
import { EventTypesList } from '@/components/bookify/event-types-list';
import { EventTypeEditor } from '@/components/bookify/event-type-editor';
import { AvailabilityEditor } from '@/components/bookify/availability-editor';
import BookingsList from '@/components/bookify/bookings-list';
import BookingDetail from '@/components/bookify/booking-detail';
import BookingPage from '@/components/bookify/booking-page';
import BookingConfirmation from '@/components/bookify/booking-confirmation';
import { Settings } from '@/components/bookify/settings';
import { IntegrationsPanel } from '@/components/bookify/integrations-panel';
import { AnalyticsDashboard } from '@/components/bookify/analytics-dashboard';
import { NotificationsPage } from '@/components/bookify/notifications-page';
import { TeamMembers } from '@/components/bookify/team-members';
import { AIChat } from '@/components/bookify/ai-chat';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function Home() {
  const { currentView, userId, setUserId, setView } = useAppStore();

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

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
      case 'landing':
        return <BookifyDashboard />;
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
      case 'settings':
        return userId ? <Settings userId={userId} /> : null;
      default:
        return <BookifyDashboard />;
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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
        <AIChat />
      </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <BookifySidebar />
      <main className="flex-1 overflow-hidden">
        <ScrollArea className="h-screen">
          <div className="p-6 lg:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentView}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {renderView()}
              </motion.div>
            </AnimatePresence>
          </div>
        </ScrollArea>
      </main>
      <AIChat />
    </div>
  );
}
