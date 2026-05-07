'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  BarChart3,
  Puzzle,
  Users,
  CalendarCheck,
  Settings,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Share2,
  Copy,
  Check,
  LogOut,
  ExternalLink,
  Sparkles,
  Bell,
  Palette,
  HelpCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/lib/store';
import { getUser, getEventTypes } from '@/lib/api';
import { NotificationBell } from '@/components/bookify/notification-bell';
import { ThemeToggle } from '@/components/bookify/theme-toggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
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
  { label: 'Analytics', icon: BarChart3, view: 'analytics' },
  { label: 'Branding', icon: Palette, view: 'branding' },
  { label: 'Questions', icon: HelpCircle, view: 'questions' },
  { label: 'Integrations', icon: Puzzle, view: 'integrations' },
  { label: 'Team', icon: Users, view: 'team' },
  { label: 'Bookings', icon: CalendarCheck, view: 'bookings' },
  { label: 'Notifications', icon: Bell, view: 'notifications' },
  { label: 'Settings', icon: Settings, view: 'settings' },
];

export function BookifySidebar() {
  const { currentView, setView, sidebarCollapsed, toggleSidebar, userId, navigateToBookingPage } = useAppStore();
  const [copiedLink, setCopiedLink] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId!),
    enabled: !!userId,
  });

  const { data: eventTypes } = useQuery({
    queryKey: ['event-types', userId],
    queryFn: () => getEventTypes(userId!),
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
    if (view === 'analytics' && currentView === 'analytics') return true;
    if (view === 'integrations' && currentView === 'integrations') return true;
    if (view === 'team' && currentView === 'team') return true;
    if (view === 'notifications' && currentView === 'notifications') return true;
    if (view === 'settings' && currentView === 'settings') return true;
    if (view === 'branding' && currentView === 'branding') return true;
    if (view === 'questions' && currentView === 'questions') return true;
    return false;
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 72 : 256 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="relative flex h-screen flex-col bg-slate-900 dark:bg-slate-950 text-white select-none overflow-hidden"
      style={{ minWidth: sidebarCollapsed ? 72 : 256, maxWidth: 280 }}
    >
      {/* Logo Section with Glow */}
      <div className="relative flex h-16 items-center gap-3 px-4">
        {/* Glow effect behind logo */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 size-9 rounded-lg bg-emerald-500/30 dark:bg-emerald-500/20 blur-lg" />
        <div className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/25 animate-gradient-shift">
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
                  hover:scale-[1.02] hover:shadow-sm active:scale-[0.98]
                  ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 hover:backdrop-blur-sm'
                  }
                `}
              >
                {/* Active indicator bar */}
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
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

      {/* Share Link Section - Improved */}
      <AnimatePresence initial={false}>
        {!sidebarCollapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mx-3 mb-3 rounded-xl bg-gradient-to-br from-slate-800 to-slate-800/80 p-3 border border-emerald-500/20 shadow-lg shadow-emerald-500/5">
              <div className="mb-2.5 flex items-center gap-2">
                <div className="flex size-5 items-center justify-center rounded-md bg-emerald-500/20">
                  <Share2 className="size-3 text-emerald-400" />
                </div>
                <span className="text-xs font-bold text-emerald-300 tracking-wide">Share my link</span>
              </div>
              <div className="mb-2.5 flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 py-2 border border-slate-600/30 shadow-inner">
                <span className="flex-1 truncate text-[11px] font-medium text-slate-200">
                  {publicLink}
                </span>
                <button
                  onClick={handleCopyLink}
                  className="shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-700 hover:text-emerald-400"
                >
                  {copiedLink ? (
                    <Check className="size-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={handleCopyLink}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 px-2 py-1.5 text-[11px] font-medium text-emerald-400 transition-colors hover:bg-emerald-500/25"
                >
                  {copiedLink ? (
                    <Check className="size-3" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                  {copiedLink ? 'Copied!' : 'Copy'}
                </button>
                <button
                  onClick={() => {
                    const firstActive = eventTypes?.find((et) => et.active);
                    if (firstActive) navigateToBookingPage(firstActive.slug);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-700/50 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-700"
                >
                  <ExternalLink className="size-3" />
                  Preview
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

      {/* User Section with Notification Bell, Theme Toggle and Pro Badge */}
      <div className="flex items-center gap-2 px-3 py-3">
        {/* Notification Bell */}
        <NotificationBell />

        {/* Theme Toggle */}
        <ThemeToggle />

        <Avatar className="size-9 shrink-0 border-2 border-slate-700">
          <AvatarImage src={user?.avatarUrl ?? ''} alt={userName} />
          <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-semibold text-white">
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
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-medium text-slate-200">{userName}</p>
                  <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-bold px-1.5 py-0 border-0 shadow-sm shadow-amber-500/20 flex items-center gap-0.5">
                    <Sparkles className="size-2.5" />
                    PRO
                  </Badge>
                </div>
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

      {/* Collapse Toggle Button - hidden on mobile (sheet context) */}
      <button
        onClick={toggleSidebar}
        className="hidden md:flex absolute -right-3 top-7 z-10 size-6 items-center justify-center rounded-full border border-slate-700 dark:border-slate-600 bg-slate-800 dark:bg-slate-700 text-slate-400 shadow-md transition-colors hover:bg-slate-700 dark:hover:bg-slate-600 hover:text-white"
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
