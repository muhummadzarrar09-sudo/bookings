'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  CalendarCheck,
  Settings,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Share2,
  Copy,
  Check,
  LogOut,
} from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/lib/store';
import { getUser } from '@/lib/api';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { AppView } from '@/lib/types';

interface NavItem {
  label: string;
  icon: React.ElementType;
  view: AppView;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, view: 'dashboard' },
  { label: 'Event Types', icon: Clock, view: 'event-types' },
  { label: 'Availability', icon: CalendarDays, view: 'availability' },
  { label: 'Bookings', icon: CalendarCheck, view: 'bookings' },
  { label: 'Settings', icon: Settings, view: 'settings' },
];

export function BookifySidebar() {
  const { currentView, setView, sidebarCollapsed, toggleSidebar, userId } = useAppStore();
  const [copiedLink, setCopiedLink] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId!),
    enabled: !!userId,
  });

  const userSlug = user?.slug ?? 'alex-johnson';
  const publicLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/${userSlug}`;

  const userName = user?.name ?? 'Demo User';
  const userEmail = user?.email ?? 'demo@bookify.io';
  const userInitials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // fallback - silently fail
    }
  };

  const isActive = (view: AppView) => {
    if (view === 'dashboard' && currentView === 'dashboard') return true;
    if (view === 'event-types' && (currentView === 'event-types' || currentView === 'event-type-editor'))
      return true;
    if (view === 'bookings' && (currentView === 'bookings' || currentView === 'booking-detail')) return true;
    if (view === 'availability' && currentView === 'availability') return true;
    if (view === 'settings' && currentView === 'settings') return true;
    return false;
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 72 : 256 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="relative flex h-screen flex-col bg-slate-900 text-white select-none"
      style={{ minWidth: sidebarCollapsed ? 72 : 256 }}
    >
      {/* Logo Section */}
      <div className="flex h-16 items-center gap-3 px-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500">
          <Calendar className="size-5 text-white" />
        </div>
        <AnimatePresence initial={false}>
          {!sidebarCollapsed && (
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden whitespace-nowrap text-lg font-bold tracking-tight"
            >
              Bookify
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <Separator className="bg-slate-700/60" />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = isActive(item.view);
            const Icon = item.icon;

            const navButton = (
              <button
                key={item.view}
                onClick={() => setView(item.view)}
                className={`
                  group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5
                  text-sm font-medium transition-all duration-200
                  ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }
                `}
              >
                {/* Active indicator bar */}
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-emerald-400"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
                <Icon
                  className={`size-5 shrink-0 transition-colors duration-200 ${
                    active ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <AnimatePresence initial={false}>
                  {!sidebarCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            );

            if (sidebarCollapsed) {
              return (
                <Tooltip key={item.view} delayDuration={0}>
                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return navButton;
          })}
        </nav>
      </ScrollArea>

      {/* Share Link Section */}
      <AnimatePresence initial={false}>
        {!sidebarCollapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-3 mb-3 rounded-lg bg-slate-800/80 p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
                <Share2 className="size-3.5" />
                Share my link
              </div>
              <div className="flex items-center gap-1.5 rounded-md bg-slate-900/80 px-2.5 py-1.5">
                <span className="flex-1 truncate text-xs text-slate-300">
                  {publicLink}
                </span>
                <button
                  onClick={handleCopyLink}
                  className="shrink-0 rounded p-1 text-slate-400 transition-colors hover:bg-slate-700 hover:text-emerald-400"
                >
                  {copiedLink ? (
                    <Check className="size-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed share icon */}
      <AnimatePresence initial={false}>
        {sidebarCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex justify-center px-2 pb-3"
          >
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <button
                  onClick={handleCopyLink}
                  className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-800 hover:text-emerald-400"
                >
                  <Share2 className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                Share my link
              </TooltipContent>
            </Tooltip>
          </motion.div>
        )}
      </AnimatePresence>

      <Separator className="bg-slate-700/60" />

      {/* User Section */}
      <div className="flex items-center gap-3 px-3 py-3">
        <Avatar className="size-9 shrink-0 border-2 border-slate-700">
          <AvatarImage src={user?.avatarUrl ?? ''} alt={userName} />
          <AvatarFallback className="bg-emerald-600 text-xs font-semibold text-white">
            {userInitials}
          </AvatarFallback>
        </Avatar>
        <AnimatePresence initial={false}>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
              className="flex min-w-0 flex-1 items-center justify-between overflow-hidden"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-200">{userName}</p>
                <p className="truncate text-xs text-slate-500">{userEmail}</p>
              </div>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <button className="shrink-0 rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300">
                    <LogOut className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  Sign out
                </TooltipContent>
              </Tooltip>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Collapse Toggle Button */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-7 z-10 flex size-6 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-400 shadow-md transition-colors hover:bg-slate-700 hover:text-white"
      >
        {sidebarCollapsed ? (
          <ChevronRight className="size-3.5" />
        ) : (
          <ChevronLeft className="size-3.5" />
        )}
      </button>
    </motion.aside>
  );
}
