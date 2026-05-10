'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X, Command, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// ── Shortcut Data ────────────────────────────────────────────────────────────

interface Shortcut {
  keys: string[];
  description: string;
}

interface ShortcutCategory {
  title: string;
  icon: React.ElementType;
  color: string;
  shortcuts: Shortcut[];
}

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  {
    title: 'Navigation',
    icon: ArrowRight,
    color: 'text-emerald-500',
    shortcuts: [
      { keys: ['⌘', '1'], description: 'Go to Dashboard' },
      { keys: ['⌘', '2'], description: 'Go to Event Types' },
      { keys: ['⌘', '3'], description: 'Go to Availability' },
      { keys: ['⌘', '4'], description: 'Go to Analytics' },
      { keys: ['⌘', '5'], description: 'Go to Bookings' },
      { keys: ['⌘', ','], description: 'Open Settings' },
    ],
  },
  {
    title: 'Actions',
    icon: Command,
    color: 'text-teal-500',
    shortcuts: [
      { keys: ['⌘', 'N'], description: 'New Event Type' },
      { keys: ['⌘', 'K'], description: 'Command Palette' },
      { keys: ['/'], description: 'Quick Search' },
    ],
  },
  {
    title: 'General',
    icon: Keyboard,
    color: 'text-amber-500',
    shortcuts: [
      { keys: ['?'], description: 'Show Keyboard Shortcuts' },
      { keys: ['Esc'], description: 'Close Dialog / Panel' },
    ],
  },
];

// ── Key Display Component ────────────────────────────────────────────────────

function KeyBadge({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md border border-border bg-muted/80 text-[11px] font-mono font-semibold text-muted-foreground shadow-sm">
      {children}
    </kbd>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

export function KeyboardShortcuts() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Open with "?" key (only when not in an input)
      if (e.key === '?' && !isInputElement(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
      // Close with Escape
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        {/* Header with gradient accent */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-emerald-500/5" />
          <DialogHeader className="relative p-6 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-200/30 dark:shadow-emerald-900/30">
                <Keyboard className="size-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">Keyboard Shortcuts</DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Navigate faster with these shortcuts
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Shortcuts List */}
        <div className="px-6 pb-6 space-y-5 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {SHORTCUT_CATEGORIES.map((category, catIndex) => {
            const CategoryIcon = category.icon;
            return (
              <motion.div
                key={category.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: catIndex * 0.08, duration: 0.3 }}
              >
                {/* Category Header */}
                <div className="flex items-center gap-2 mb-3">
                  <CategoryIcon className={`size-4 ${category.color}`} />
                  <h3 className="text-sm font-semibold text-foreground">{category.title}</h3>
                  <div className="flex-1 h-px bg-border/60" />
                </div>

                {/* Shortcuts */}
                <div className="space-y-1.5">
                  {category.shortcuts.map((shortcut) => (
                    <div
                      key={shortcut.description}
                      className="flex items-center justify-between gap-4 px-3 py-2 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                        {shortcut.description}
                      </span>
                      <div className="flex items-center gap-1">
                        {shortcut.keys.map((key, i) => (
                          <span key={i} className="flex items-center gap-1">
                            <KeyBadge>{key}</KeyBadge>
                            {i < shortcut.keys.length - 1 && (
                              <span className="text-muted-foreground/40 text-xs mx-0.5">+</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {catIndex < SHORTCUT_CATEGORIES.length - 1 && (
                  <Separator className="mt-4" />
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Footer hint */}
        <div className="border-t border-border/60 px-6 py-3 bg-muted/20">
          <p className="text-xs text-muted-foreground text-center">
            Press <KeyBadge>?</KeyBadge> anytime to open this panel
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function isInputElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}
