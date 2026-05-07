'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  CalendarOff,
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
  Mail,
  Globe,
  Plus,
  Pin,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '@/lib/store';
import { getUser, getEventTypes } from '@/lib/api';
import { NotificationBell } from '@/components/bookings/notification-bell';
import { ThemeToggle } from '@/components/bookings/theme-toggle';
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
  shortcut?: string;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, view: 'dashboard', shortcut: '⌘1' },
  { label: 'Event Types', icon: Clock, view: 'event-types', shortcut: '⌘2' },
  { label: 'Availability', icon: CalendarDays, view: 'availability', shortcut: '⌘3' },
  { label: 'Date Overrides', icon: CalendarOff, view: 'schedule-overrides' },
];

const navItemsScheduling: NavItem[] = [
  { label: 'Analytics', icon: BarChart3, view: 'analytics', shortcut: '⌘4' },
  { label: 'Workflows', icon: Sparkles, view: 'workflows' },
  { label: 'Branding', icon: Palette, view: 'branding' },
  { label: 'Questions', icon: HelpCircle, view: 'questions' },
  { label: 'Email Templates', icon: Mail, view: 'email-templates' },
  { label: 'Webhooks', icon: Globe, view: 'webhooks' },
  { label: 'Integrations', icon: Puzzle, view: 'integrations' },
  { label: 'Team', icon: Users, view: 'team' },
];

const navItemsAccount: NavItem[] = [
  { label: 'Bookings', icon: CalendarCheck, view: 'bookings', shortcut: '⌘5' },
  { label: 'Notifications', icon: Bell, view: 'notifications' },
  { label: 'Settings', icon: Settings, view: 'settings', shortcut: '⌘,' },
];

// ── Background Particles ──────────────────────────────────────────────────────
function SidebarParticles() {
  const particles = Array.from({ length: 30 }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 1 + Math.random() * 2,
    opacity: 0.03 + Math.random() * 0.06,
    duration: 15 + Math.random() * 20,
    delay: Math.random() * 10,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-emerald-400"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.x}%`,
            top: `${p.y}%`,
            opacity: p.opacity,
          }}
          animate={{
            y: [0, -20, 0],
            x: [0, Math.random() > 0.5 ? 10 : -10, 0],
            opacity: [p.opacity, p.opacity * 1.5, p.opacity],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

// ── Current Time Clock ────────────────────────────────────────────────────────
function CurrentTimeClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-1.5 text-slate-500">
      <Clock className="size-3" />
      <span className="text-[11px] font-mono tabular-nums">
        {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  );
}

export function BookingsSidebar() {
  const { currentView, setView, sidebarCollapsed, toggleSidebar, userId, navigateToBookingPage, navigateToEventType } = useAppStore();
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
  const userEmail = user?.email ?? 'demo@bookings.io';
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
    if (view === 'schedule-overrides' && currentView === 'schedule-overrides') return true;
    if (view === 'analytics' && currentView === 'analytics') return true;
    if (view === 'integrations' && currentView === 'integrations') return true;
    if (view === 'team' && currentView === 'team') return true;
    if (view === 'notifications' && currentView === 'notifications') return true;
    if (view === 'settings' && currentView === 'settings') return true;
    if (view === 'workflows' && currentView === 'workflows') return true;
    if (view === 'branding' && currentView === 'branding') return true;
    if (view === 'questions' && currentView === 'questions') return true;
    if (view === 'email-templates' && currentView === 'email-templates') return true;
    if (view === 'webhooks' && currentView === 'webhooks') return true;
    return false;
  };

  const sidebarContent = (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 72 : 256 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="relative flex h-screen flex-col bg-slate-900 dark:bg-slate-950 text-white select-none overflow-y-auto overflow-x-hidden"
      style={{ minWidth: sidebarCollapsed ? 72 : 256, maxWidth: 280 }}
    >
      {/* Background particles — clipped to sidebar bounds */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <SidebarParticles />
      </div>

      {/* Logo Section with Glow - Staggered Entrance */}
      <div className="relative flex h-16 items-center gap-3 px-4">
        {/* Glow effect behind logo */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 size-9 rounded-lg bg-emerald-500/30 dark:bg-emerald-500/20 blur-lg" />
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
          className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/25 animate-gradient-shift"
        >
          <Calendar className="size-5 text-white" />
        </motion.div>
        <AnimatePresence initial={false}>
          {!sidebarCollapsed && (
            <motion.span
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.3, delay: 0.15 }}
              className="overflow-hidden whitespace-nowrap text-lg font-bold tracking-tight"
            >
              Bookings
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <Separator className="bg-slate-700/60" />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="flex flex-col gap-1">
          {/* Pinned/Favorites Section */}
          {!sidebarCollapsed && (
            <div className="flex items-center gap-1.5 px-3 py-1 mb-1">
              <Pin className="size-2.5 text-slate-500" />
              <span className="nav-section-label" style={{ padding: 0, marginTop: 0 }}>Pinned</span>
            </div>
          )}
          {sidebarCollapsed && (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <div className="flex justify-center py-1">
                  <div className="size-1 rounded-full bg-emerald-500/40" />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>Pinned</TooltipContent>
            </Tooltip>
          )}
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
                  hover:scale-[1.02] hover:shadow-sm active:scale-[0.98] nav-ripple
                  ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 hover:backdrop-blur-sm'
                  }
                `}
              >
                {/* Active indicator bar with glow pulse */}
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-glow-pulse"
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
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="overflow-hidden whitespace-nowrap flex-1"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {/* Keyboard shortcut hint - only show when expanded */}
                {!sidebarCollapsed && item.shortcut && (
                  <span className="shrink-0 text-[10px] font-mono text-slate-600 group-hover:text-slate-500 transition-colors bg-slate-800/50 px-1 py-0.5 rounded">
                    {item.shortcut}
                  </span>
                )}
              </button>
            );

            if (sidebarCollapsed) {
              return (
                <Tooltip key={item.view} delayDuration={0}>
                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    <div className="flex items-center gap-2">
                      {item.label}
                      {item.shortcut && (
                        <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1 py-0.5 rounded">{item.shortcut}</span>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return navButton;
          })}

          {/* Separator + Scheduling Section */}
          <div className="my-2 mx-3 h-px bg-gradient-to-r from-transparent via-slate-700/60 to-transparent" />
          {!sidebarCollapsed && (
            <span className="nav-section-label">Scheduling</span>
          )}
          {sidebarCollapsed && (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <div className="flex justify-center py-1">
                  <div className="size-1 rounded-full bg-teal-500/40" />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>Scheduling</TooltipContent>
            </Tooltip>
          )}
          {navItemsScheduling.map((item) => {
            const active = isActive(item.view);
            const Icon = item.icon;

            const navButton = (
              <button
                key={item.view}
                onClick={() => setView(item.view)}
                className={`
                  group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5
                  text-sm font-medium transition-all duration-200
                  hover:scale-[1.02] hover:shadow-sm active:scale-[0.98] nav-ripple
                  ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 hover:backdrop-blur-sm'
                  }
                `}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-glow-pulse"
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
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="overflow-hidden whitespace-nowrap flex-1"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {!sidebarCollapsed && item.shortcut && (
                  <span className="shrink-0 text-[10px] font-mono text-slate-600 group-hover:text-slate-500 transition-colors bg-slate-800/50 px-1 py-0.5 rounded">
                    {item.shortcut}
                  </span>
                )}
              </button>
            );

            if (sidebarCollapsed) {
              return (
                <Tooltip key={item.view} delayDuration={0}>
                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    <div className="flex items-center gap-2">
                      {item.label}
                      {item.shortcut && (
                        <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1 py-0.5 rounded">{item.shortcut}</span>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return navButton;
          })}

          {/* Separator + Account Section */}
          <div className="my-2 mx-3 h-px bg-gradient-to-r from-transparent via-slate-700/60 to-transparent" />
          {!sidebarCollapsed && (
            <span className="nav-section-label">Account</span>
          )}
          {sidebarCollapsed && (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <div className="flex justify-center py-1">
                  <div className="size-1 rounded-full bg-amber-500/40" />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>Account</TooltipContent>
            </Tooltip>
          )}
          {navItemsAccount.map((item) => {
            const active = isActive(item.view);
            const Icon = item.icon;

            const navButton = (
              <button
                key={item.view}
                onClick={() => setView(item.view)}
                className={`
                  group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5
                  text-sm font-medium transition-all duration-200
                  hover:scale-[1.02] hover:shadow-sm active:scale-[0.98] nav-ripple
                  ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 hover:backdrop-blur-sm'
                  }
                `}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-glow-pulse"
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
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="overflow-hidden whitespace-nowrap flex-1"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {!sidebarCollapsed && item.shortcut && (
                  <span className="shrink-0 text-[10px] font-mono text-slate-600 group-hover:text-slate-500 transition-colors bg-slate-800/50 px-1 py-0.5 rounded">
                    {item.shortcut}
                  </span>
                )}
              </button>
            );

            if (sidebarCollapsed) {
              return (
                <Tooltip key={item.view} delayDuration={0}>
                  <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    <div className="flex items-center gap-2">
                      {item.label}
                      {item.shortcut && (
                        <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1 py-0.5 rounded">{item.shortcut}</span>
                      )}
                    </div>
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

      {/* User Section with Notification Bell, Theme Toggle, Clock and Pro Badge */}
      <div className="user-section-expand flex items-center gap-2 px-3 py-3">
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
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
                <div className="flex items-center gap-2">
                  <p className="truncate text-xs text-slate-500">{userEmail}</p>
                  <CurrentTimeClock />
                </div>
                {/* Expanded info on hover */}
                <div className="user-expanded-info">
                  <div className="flex items-center gap-2 pt-1">
                    <Mail className="size-3 text-slate-500" />
                    <span className="truncate text-[10px] text-slate-400">{userEmail}</span>
                  </div>
                </div>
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

    </motion.aside>
  );

  return (
    <div className="relative flex h-screen shrink-0">
      {sidebarContent}
      {/* Collapse Toggle Button - positioned outside sidebar flow */}
      <button
        onClick={toggleSidebar}
        className="hidden md:flex absolute -right-3 top-7 z-50 size-6 items-center justify-center rounded-full border border-slate-700 dark:border-slate-600 bg-slate-800 dark:bg-slate-700 text-slate-400 shadow-md transition-colors hover:bg-slate-700 dark:hover:bg-slate-600 hover:text-white"
      >
        {sidebarCollapsed ? (
          <ChevronRight className="size-3.5" />
        ) : (
          <ChevronLeft className="size-3.5" />
        )}
      </button>

      {/* Quick Create FAB */}
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>
          <button
            onClick={() => navigateToEventType(null)}
            className="absolute -right-3 bottom-20 z-50 quick-create-fab"
          >
            <Plus className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          Create new event type
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
