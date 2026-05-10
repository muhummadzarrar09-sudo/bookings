'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CalendarPlus, CheckCircle2, XCircle, RefreshCw, Check, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { Notification } from '@/lib/types';

const notificationIcons: Record<Notification['type'], React.ElementType> = {
  booking_created: CalendarPlus,
  booking_confirmed: CheckCircle2,
  booking_cancelled: XCircle,
  booking_rescheduled: RefreshCw,
};

const notificationColors: Record<Notification['type'], string> = {
  booking_created: 'text-emerald-500 bg-emerald-500/10',
  booking_confirmed: 'text-teal-500 bg-teal-500/10',
  booking_cancelled: 'text-rose-500 bg-rose-500/10',
  booking_rescheduled: 'text-amber-500 bg-amber-500/10',
};

const borderColors: Record<Notification['type'], string> = {
  booking_created: 'border-l-emerald-500',
  booking_confirmed: 'border-l-teal-500',
  booking_cancelled: 'border-l-rose-500',
  booking_rescheduled: 'border-l-amber-500',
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
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function NotificationBell() {
  const { notifications, markAsRead, markAllAsRead, setView, navigateToBooking } = useAppStore();
  const [open, setOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const latestNotifications = notifications.slice(0, 5);

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    if (notification.bookingId) {
      setOpen(false);
      navigateToBooking(notification.bookingId);
    }
  };

  const handleViewAll = () => {
    setOpen(false);
    setView('notifications');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative flex size-9 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:bg-slate-800 hover:text-slate-200">
          <motion.div
            key={`bell-${notifications.length}`}
            initial={{ rotate: 0 }}
            animate={{ rotate: [0, -15, 15, -10, 10, 0] }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
          >
            <Bell className="size-5" />
          </motion.div>
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                className="absolute -right-0.5 -top-0.5 flex items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-lg shadow-emerald-500/30"
                style={{ minWidth: 18, height: 18 }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 rounded-xl border-slate-200 bg-white p-0 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Notifications
          </h3>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="h-7 gap-1 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
              >
                <Check className="size-3" />
                Mark all read
              </Button>
            )}
          </div>
        </div>
        <Separator />

        {/* Notification List */}
        {latestNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 px-4">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
              <Bell className="size-6 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              No notifications yet
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              We&apos;ll let you know when something arrives
            </p>
          </div>
        ) : (
          <ScrollArea className="max-h-96">
            <div className="flex flex-col">
              {latestNotifications.map((notification, index) => {
                const Icon = notificationIcons[notification.type];
                const colorClass = notificationColors[notification.type];
                const borderColor = borderColors[notification.type];

                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.2 }}
                  >
                    <button
                      onClick={() => handleNotificationClick(notification)}
                      className={`
                        group relative flex w-full items-start gap-3 px-4 py-3 text-left
                        transition-colors duration-150
                        ${!notification.read ? `border-l-[3px] ${borderColor} bg-slate-50/80 dark:bg-slate-800/50` : 'border-l-[3px] border-l-transparent'}
                        hover:bg-slate-100 dark:hover:bg-slate-800
                      `}
                    >
                      {/* Icon */}
                      <div className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${colorClass}`}>
                        <Icon className="size-4" />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm leading-tight ${!notification.read ? 'font-semibold text-slate-900 dark:text-slate-100' : 'font-medium text-slate-600 dark:text-slate-400'}`}>
                            {notification.title}
                          </p>
                          {!notification.read && (
                            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-500 line-clamp-2">
                          {notification.description}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-600">
                          {formatTimeAgo(notification.timestamp)}
                        </p>
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        {latestNotifications.length > 0 && (
          <>
            <Separator />
            <button
              onClick={handleViewAll}
              className="flex w-full items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-emerald-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300 rounded-b-xl"
            >
              View all notifications
              <ArrowRight className="size-3" />
            </button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
