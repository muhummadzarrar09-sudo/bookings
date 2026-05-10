'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Pin,
  PinOff,
  Trash2,
  Plus,
  StickyNote,
  Send,
  FileText,
  Clock,
  User as UserIcon,
  AlertCircle,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { getMeetingNotes, createMeetingNote, updateMeetingNote, deleteMeetingNote } from '@/lib/api';
import type { MeetingNote } from '@/lib/types';

// ── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return format(parseISO(dateString), 'MMM d, yyyy');
}

// ── Props ────────────────────────────────────────────────────────────────────

interface MeetingNotesPanelProps {
  bookingId: string;
  userId: string;
}

// ── Main Component ───────────────────────────────────────────────────────────

export function MeetingNotesPanel({ bookingId, userId }: MeetingNotesPanelProps) {
  const [notes, setNotes] = useState<MeetingNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MeetingNote | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingPinId, setTogglingPinId] = useState<string | null>(null);

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getMeetingNotes(bookingId);
      setNotes(data);
    } catch {
      toast.error('Failed to load meeting notes');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  // Create a new note
  const handleCreate = async () => {
    if (!newContent.trim()) return;
    setSubmitting(true);
    try {
      const note = await createMeetingNote({
        bookingId,
        content: newContent.trim(),
        userId,
      });
      setNotes((prev) => [note, ...prev]);
      setNewContent('');
      toast.success('Note added');
    } catch {
      toast.error('Failed to add note');
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle pin
  const handleTogglePin = async (note: MeetingNote) => {
    setTogglingPinId(note.id);
    try {
      const updated = await updateMeetingNote(note.id, { pinned: !note.pinned, userId: userId || undefined }); // SEC: ISSUE-5
      setNotes((prev) =>
        prev.map((n) => (n.id === note.id ? updated : n))
      );
      toast.success(note.pinned ? 'Note unpinned' : 'Note pinned');
    } catch {
      toast.error('Failed to update pin');
    } finally {
      setTogglingPinId(null);
    }
  };

  // Delete note
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (!userId) { toast.error('Not authenticated'); return } // SEC: ISSUE-5
      await deleteMeetingNote(deleteTarget.id, userId);
      setNotes((prev) => prev.filter((n) => n.id !== deleteTarget.id));
      toast.success('Note deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete note');
    } finally {
      setDeleting(false);
    }
  };

  // Separate pinned and unpinned
  const pinnedNotes = notes.filter((n) => n.pinned);
  const unpinnedNotes = notes.filter((n) => !n.pinned);

  return (
    <Card className="overflow-hidden border-0 shadow-md">
      {/* Emerald accent bar */}
      <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
              <FileText className="size-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Meeting Notes</h3>
              <p className="text-[11px] text-muted-foreground">
                {notes.length === 0 ? 'No notes yet' : `${notes.length} note${notes.length !== 1 ? 's' : ''}${pinnedNotes.length > 0 ? ` · ${pinnedNotes.length} pinned` : ''}`}
              </p>
            </div>
          </div>
          {notes.length > 0 && (
            <Badge
              variant="secondary"
              className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
            >
              {notes.length}
            </Badge>
          )}
        </div>

        {/* Add note form */}
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mb-5"
        >
          <div className="p-4 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40 bg-gradient-to-br from-emerald-50/60 to-teal-50/40 dark:from-emerald-950/20 dark:to-teal-950/10">
            <Textarea
              placeholder="Write a meeting note..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              rows={3}
              className="resize-none transition-all duration-200 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 dark:focus:ring-emerald-500/30 dark:focus:border-emerald-600 hover:border-emerald-200 dark:hover:border-emerald-800 bg-white dark:bg-card"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleCreate();
                }
              }}
            />
            <div className="flex items-center justify-between mt-3">
              <p className="text-[11px] text-muted-foreground">
                {newContent.length > 0 ? `${newContent.length} chars` : '⌘+Enter to submit'}
              </p>
              <Button
                size="sm"
                className="gap-1.5 h-8 text-xs bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm hover:shadow-md transition-all duration-200"
                onClick={handleCreate}
                disabled={submitting || !newContent.trim()}
              >
                {submitting ? (
                  <motion.div
                    className="size-3.5 rounded-full border-2 border-white/30 border-t-white"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                  />
                ) : (
                  <Send className="size-3.5" />
                )}
                {submitting ? 'Adding...' : 'Add Note'}
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Notes list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="skeleton-shimmer h-20 rounded-lg bg-muted/50"
              />
            ))}
          </div>
        ) : notes.length === 0 ? (
          /* Empty state */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="text-center py-10"
          >
            <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 animate-float">
              <StickyNote className="size-7 text-emerald-400 dark:text-emerald-500" />
            </div>
            <h4 className="text-sm font-medium text-foreground">No meeting notes</h4>
            <p className="text-xs text-muted-foreground/70 mt-1.5 max-w-[240px] mx-auto">
              Add notes to capture key discussion points, action items, or follow-ups for this meeting.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
            {/* Pinned notes section */}
            <AnimatePresence>
              {pinnedNotes.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Pin className="size-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      Pinned
                    </span>
                    <Badge variant="secondary" className="text-[9px] h-4 px-1.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                      {pinnedNotes.length}
                    </Badge>
                  </div>
                  <div className="space-y-2 mb-4">
                    {pinnedNotes.map((note, index) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        index={index}
                        onTogglePin={handleTogglePin}
                        onDelete={setDeleteTarget}
                        togglingPinId={togglingPinId}
                        isPinnedSection
                      />
                    ))}
                  </div>
                  {unpinnedNotes.length > 0 && <Separator className="my-3" />}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Unpinned notes */}
            {unpinnedNotes.length > 0 && (
              <div>
                {pinnedNotes.length > 0 && (
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="size-3 text-muted-foreground" />
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Recent
                    </span>
                  </div>
                )}
                <div className="space-y-2">
                  {unpinnedNotes.map((note, index) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      index={index}
                      onTogglePin={handleTogglePin}
                      onDelete={setDeleteTarget}
                      togglingPinId={togglingPinId}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="size-5 text-destructive" />
              Delete Note
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this note? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteTarget && (
            <div className="p-3 rounded-lg bg-muted/50 border text-sm text-foreground line-clamp-3">
              {deleteTarget.content}
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting} className="gap-1.5">
              {deleting ? (
                <motion.div
                  className="size-3.5 rounded-full border-2 border-white/30 border-t-white"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              {deleting ? 'Deleting...' : 'Delete Note'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ── Note Card Sub-component ──────────────────────────────────────────────────

function NoteCard({
  note,
  index,
  onTogglePin,
  onDelete,
  togglingPinId,
  isPinnedSection = false,
}: {
  note: MeetingNote;
  index: number;
  onTogglePin: (note: MeetingNote) => void;
  onDelete: (note: MeetingNote) => void;
  togglingPinId: string | null;
  isPinnedSection?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0 }}
      transition={{ duration: 0.2, delay: index * 0.04 }}
      layout
      className={`group relative rounded-xl border transition-all duration-200 hover:shadow-md card-glow ${
        isPinnedSection
          ? 'border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/30 dark:bg-emerald-950/10 hover:border-emerald-300 dark:hover:border-emerald-700/50'
          : 'border-border/60 bg-card hover:border-emerald-200/80 dark:hover:border-emerald-800/50'
      }`}
    >
      {/* Pinned indicator line */}
      {note.pinned && (
        <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl bg-gradient-to-b from-emerald-400 to-teal-500" />
      )}

      <div className="p-4 pl-5">
        {/* Note content */}
        <p className="text-sm text-foreground whitespace-pre-wrap break-words leading-relaxed">
          {note.content}
        </p>

        {/* Footer: author + time + actions */}
        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-border/30">
          <div className="flex items-center gap-3">
            {/* Author */}
            {note.user && (
              <div className="flex items-center gap-1.5">
                <UserIcon className="size-3 text-muted-foreground/60" />
                <span className="text-[11px] text-muted-foreground">
                  {note.user.name}
                </span>
              </div>
            )}
            {/* Timestamp */}
            <div className="flex items-center gap-1">
              <Clock className="size-3 text-muted-foreground/50" />
              <span className="text-[11px] text-muted-foreground/70">
                {timeAgo(note.createdAt)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {/* Pin toggle */}
            <Button
              variant="ghost"
              size="icon"
              className={`size-7 transition-all duration-200 ${
                note.pinned
                  ? 'text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                  : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
              }`}
              onClick={() => onTogglePin(note)}
              disabled={togglingPinId === note.id}
              title={note.pinned ? 'Unpin note' : 'Pin note'}
            >
              {togglingPinId === note.id ? (
                <motion.div
                  className="size-3.5 rounded-full border-2 border-emerald-400/30 border-t-emerald-500"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.6, repeat: Infinity, ease: 'linear' }}
                />
              ) : note.pinned ? (
                <PinOff className="size-3.5" />
              ) : (
                <Pin className="size-3.5" />
              )}
            </Button>

            {/* Delete */}
            <Button
              variant="ghost"
              size="icon"
              className="size-7 opacity-0 group-hover:opacity-100 transition-all duration-200 text-muted-foreground hover:text-destructive hover:bg-red-50 dark:hover:bg-red-950/30"
              onClick={() => onDelete(note)}
              title="Delete note"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
