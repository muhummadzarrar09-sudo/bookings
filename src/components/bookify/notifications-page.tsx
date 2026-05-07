'use client';

import { useMemo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, CalendarPlus, CheckCircle2, XCircle, RefreshCw, Check, CheckCheck, Inbox } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/lib/store';
import { getBookings } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Notification, Booking } from '@/lib/types';

const notificationIcons: Record<Notification['type'], React.ElementType> = {
  booking_created: CalendarPlus,
  booking_confirmed: CheckCircle2,
  booking_cancelled: XCircle,
  booking_rescheduled: RefreshCw,
};

const notificationColors: Record<Notification['type'], string> = {
  booking_created: 'text-emerald-600 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-500/15',
  booking_confirmed: 'text-teal-600 bg-teal-100 dark:text-teal-400 dark:bg-teal-500/15',
  booking_cancelled: 'text-rose-600 bg-rose-100 dark:text-rose-400 dark:bg-rose-500/15',
  booking_rescheduled: 'text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-500/15',
};

const borderColors: Record<Notification['type'], string> = {
  booking_created: 'border-l-emerald-500',
  booking_confirmed: 'border-l-teal-500',
  booking_cancelled: 'border-l-rose-500',
  booking_rescheduled: 'border-l-amber-500',
};

const bgColors: Record<Notification['type'], string> = {
  booking_created: 'bg-emerald-50/50 dark:bg-emerald-500/5',
  booking_confirmed: 'bg-teal-50/50 dark:bg-teal-500/5',
  booking_cancelled: 'bg-rose-50/50 dark:bg-rose-500/5',
  booking_rescheduled: 'bg-amber-50/50 dark:bg-amber-500/5',
};

function formatTimeAgo(timestamp: string): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getDateGroup(timestamp: string): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  // Check if today
  if (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  ) {
    return 'Today';
  }

  // Check if yesterday
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  ) {
    return 'Yesterday';
  }

  if (diffDays < 7) return 'This Week';

  return 'Earlier';
}

function generateNotificationsFromBookings(bookings: Booking[]): Notification[] {
  const notifications: Notification[] = [];

  for (const booking of bookings) {
    // New booking notification
    const createdTime = new Date(booking.createdAt);
    // Make some "recent" by adjusting timestamps
    const hoursAgo = Math.floor(Math.random() * 72);
    const adjustedCreatedTime = new Date(Date.now() - hoursAgo * 3600000);

    notifications.push({
      id: `notif-created-${booking.id}`,
      type: 'booking_created',
      title: 'New booking received',
      description: `${booking.inviteeName} booked ${booking.eventType?.title ?? 'an event'} for ${new Date(booking.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      timestamp: adjustedCreatedTime.toISOString(),
      read: hoursAgo > 12, // Older ones are read
      bookingId: booking.id,
      eventTypeId: booking.eventTypeId,
    });

    // If confirmed, add confirmation notification
    if (booking.status === 'confirmed') {
      const confirmedTime = new Date(adjustedCreatedTime.getTime() + 5 * 60000); // 5 min after creation
      notifications.push({
        id: `notif-confirmed-${booking.id}`,
        type: 'booking_confirmed',
        title: 'Booking confirmed',
        description: `${booking.inviteeName}'s booking has been confirmed`,
        timestamp: confirmedTime.toISOString(),
        read: hoursAgo > 6,
        bookingId: booking.id,
        eventTypeId: booking.eventTypeId,
      });
    }

    // If cancelled, add cancellation notification
    if (booking.status === 'cancelled') {
      const cancelledTime = new Date(adjustedCreatedTime.getTime() + 30 * 60000); // 30 min after creation
      notifications.push({
        id: `notif-cancelled-${booking.id}`,
        type: 'booking_cancelled',
        title: 'Booking cancelled',
        description: `${booking.inviteeName} cancelled their booking`,
        timestamp: cancelledTime.toISOString(),
        read: hoursAgo > 3,
        bookingId: booking.id,
        eventTypeId: booking.eventTypeId,
      });
    }
  }

  // Sort by timestamp, newest first
  notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return notifications;
}

type FilterTab = 'all' | 'unread' | 'bookings' | 'cancelled';

export function NotificationsPage() {
  const { userId, notifications, setNotifications, markAsRead, markAllAsRead, navigateToBooking } = useAppStore();

  // Fetch bookings to generate notifications
  const { data: bookings } = useQuery({
    queryKey: ['bookings-all', userId],
    queryFn: () => getBookings({ hostId: userId! }),
    enabled: !!userId,
  });

  // Generate notifications from bookings on first load
  useEffect(() => {
    if (bookings && bookings.length > 0 && notifications.length === 0) {
      const generated = generateNotificationsFromBookings(bookings);
      setNotifications(generated);
    }
  }, [bookings, notifications.length, setNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications = useMemo(() => {
    return (filter: FilterTab) => {
      switch (filter) {
        case 'unread':
          return notifications.filter((n) => !n.read);
        case 'bookings':
          return notifications.filter((n) => n.type === 'booking_created' || n.type === 'booking_confirmed');
        case 'cancelled':
          return notifications.filter((n) => n.type === 'booking_cancelled');
        default:
          return notifications;
      }
    };
  }, [notifications]);

  const groupNotifications = (items: Notification[]) => {
    const groups: Record<string, Notification[]> = {};
    const groupOrder = ['Today', 'Yesterday', 'This Week', 'Earlier'];

    for (const notification of items) {
      const group = getDateGroup(notification.timestamp);
      if (!groups[group]) groups[group] = [];
      groups[group].push(notification);
    }

    return groupOrder
      .filter((g) => groups[g])
      .map((g) => ({ label: g, items: groups[g] }));
  };

  const [currentTab, setCurrentTab] = useState<FilterTab>('all');

  const currentNotifications = filteredNotifications(currentTab);
  const grouped = groupNotifications(currentNotifications);

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    if (notification.bookingId) {
      navigateToBooking(notification.bookingId);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-500/15">
              <Bell className="size-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                Notifications
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {unreadCount > 0
                  ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
                  : 'All caught up!'}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllAsRead}
              className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 dark:border-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20"
            >
              <CheckCheck className="size-4" />
              Mark all as read
            </Button>
          )}
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="mb-6"
      >
        <Tabs value={currentTab} onValueChange={(v) => setCurrentTab(v as FilterTab)}>
          <TabsList className="bg-slate-100 dark:bg-slate-800">
            <TabsTrigger value="all" className="gap-1.5">
              All
              {notifications.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-[10px]">
                  {notifications.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="unread" className="gap-1.5">
              Unread
              {unreadCount > 0 && (
                <Badge className="ml-1 h-5 min-w-5 px-1.5 bg-emerald-500 text-[10px] text-white hover:bg-emerald-600">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Notification Groups */}
      {grouped.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card className="border-dashed card-glow">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="flex size-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 animate-float">
                <Inbox className="size-8 text-slate-400 dark:text-slate-500" />
              </div>
              <h3 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                No notifications
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {currentTab === 'unread'
                  ? "You've read all your notifications"
                  : currentTab === 'cancelled'
                    ? 'No cancelled booking notifications'
                    : currentTab === 'bookings'
                      ? 'No booking notifications yet'
                      : "When you get notifications, they'll show up here"}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {grouped.map((group, groupIndex) => (
            <motion.div
              key={group.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: groupIndex * 0.08 }}
            >
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {group.label}
              </h2>
              <div className="space-y-2">
                {group.items.map((notification, index) => {
                  const Icon = notificationIcons[notification.type];
                  const colorClass = notificationColors[notification.type];
                  const borderColor = borderColors[notification.type];
                  const bgColor = bgColors[notification.type];

                  return (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: groupIndex * 0.08 + index * 0.03 }}
                    >
                      <Card
                        className={`
                          group cursor-pointer transition-all duration-200 hover:shadow-md dark:hover:shadow-emerald-500/5
                          border-l-[3px] ${borderColor}
                          ${!notification.read ? bgColor : ''}
                          hover:-translate-y-0.5 card-glow
                        `}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <CardContent className="flex items-start gap-4 p-4">
                          {/* Icon */}
                          <div className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${colorClass} transition-transform duration-200 group-hover:scale-110`}>
                            <Icon className="size-5" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className={`text-sm ${!notification.read ? 'font-semibold text-slate-900 dark:text-slate-100' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                                    {notification.title}
                                  </p>
                                  {!notification.read && (
                                    <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
                                  )}
                                </div>
                                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                                  {notification.description}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                  {formatTimeAgo(notification.timestamp)}
                                </span>
                                {!notification.read && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-slate-400 hover:text-emerald-600"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      markAsRead(notification.id);
                                    }}
                                  >
                                    <Check className="size-3.5" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
