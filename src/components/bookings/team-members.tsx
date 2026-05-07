'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  UserPlus,
  Mail,
  Shield,
  Eye,
  Circle,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowRight,
  Sparkles,
  Clock,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

// ── Types ────────────────────────────────────────────────────────────────────

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Member' | 'Viewer';
  avatarUrl: string | null;
  status: 'online' | 'offline';
  events: string[];
}

// ── Mock Data ────────────────────────────────────────────────────────────────

const initialTeamMembers: TeamMember[] = [
  { id: '1', name: 'Alex Johnson', email: 'demo@bookings.com', role: 'Admin', avatarUrl: null, status: 'online', events: ['Quick Chat', 'Strategy Session'] },
  { id: '2', name: 'Sarah Miller', email: 'sarah@bookings.com', role: 'Member', avatarUrl: null, status: 'online', events: ['Design Review'] },
  { id: '3', name: 'James Wilson', email: 'james@bookings.com', role: 'Member', avatarUrl: null, status: 'offline', events: ['Consultation'] },
  { id: '4', name: 'Emily Chen', email: 'emily@bookings.com', role: 'Viewer', avatarUrl: null, status: 'offline', events: [] },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function roleBadgeConfig(role: string) {
  switch (role) {
    case 'Admin':
      return { className: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25', icon: Shield };
    case 'Member':
      return { className: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/25', icon: Users };
    case 'Viewer':
      return { className: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700', icon: Eye };
    default:
      return { className: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700', icon: Eye };
  }
}

// ── Team Member Card ─────────────────────────────────────────────────────────

function TeamMemberCard({
  member,
  onEditRole,
  onRemove,
}: {
  member: TeamMember;
  onEditRole: (id: string, role: TeamMember['role']) => void;
  onRemove: (id: string) => void;
}) {
  const roleConfig = roleBadgeConfig(member.role);
  const RoleIcon = roleConfig.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -2 }}
    >
      <Card className="overflow-hidden border-0 shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-1 gradient-border">
        {/* Gradient top accent */}
        <div className="h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />

        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            {/* Avatar + Info */}
            <div className="flex items-start gap-3 min-w-0">
              <div className="relative shrink-0">
                <Avatar className="size-11 border-2 border-background shadow-sm avatar-hover-rotate">
                  <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-sm font-semibold">
                    {getInitials(member.name)}
                  </AvatarFallback>
                </Avatar>
                {/* Status indicator */}
                <div className={`absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-background ${
                  member.status === 'online' ? 'bg-green-500' : 'bg-slate-400'
                }`} />
                {member.status === 'online' && (
                  <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-green-400 animate-ping opacity-50" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground truncate">{member.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                  <Mail className="size-3" />
                  <span className="truncate">{member.email}</span>
                </div>
              </div>
            </div>

            {/* Actions dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEditRole(member.id, member.role === 'Admin' ? 'Member' : member.role === 'Member' ? 'Viewer' : 'Admin')}>
                  <Pencil className="size-3.5 mr-2" />
                  Change Role
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onRemove(member.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="size-3.5 mr-2" />
                  Remove
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Role badge */}
          <div className="mt-3 flex items-center gap-2">
            <Badge variant="outline" className={`${roleConfig.className} text-[11px] font-medium px-2 py-0.5`}>
              <RoleIcon className="size-3 mr-1" />
              {member.role}
            </Badge>
            <span className={`text-[11px] font-medium flex items-center gap-1 ${
              member.status === 'online' ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-500'
            }`}>
              <Circle className={`size-2 ${member.status === 'online' ? 'fill-green-500' : 'fill-slate-400'}`} />
              {member.status === 'online' ? 'Online' : 'Offline'}
            </span>
          </div>

          {/* Events */}
          {member.events.length > 0 && (
            <div className="mt-3 pt-3 border-t">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
                Event Types
              </p>
              <div className="flex flex-wrap gap-1.5">
                {member.events.map((event) => (
                  <Badge
                    key={event}
                    variant="secondary"
                    className="text-[11px] bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-800/50 dark:hover:bg-emerald-500/15"
                  >
                    <Clock className="size-2.5 mr-1" />
                    {event}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {member.events.length === 0 && (
            <div className="mt-3 pt-3 border-t">
              <p className="text-[11px] text-muted-foreground italic dark:text-muted-foreground/70">No event types assigned</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Invite Dialog ────────────────────────────────────────────────────────────

function InviteDialog({
  open,
  onOpenChange,
  onInvite,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvite: (email: string, role: TeamMember['role']) => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamMember['role']>('Member');
  const [sending, setSending] = useState(false);

  const handleInvite = async () => {
    if (!email.trim()) {
      toast.error('Please enter an email address');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSending(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 800));
    onInvite(email, role);
    setEmail('');
    setRole('Member');
    setSending(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="size-5 text-emerald-500" />
            Invite Team Member
          </DialogTitle>
          <DialogDescription>
            Send an invitation to join your team. They&apos;ll receive an email with a link to join.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="invite-email" className="text-sm">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="invite-email"
                type="email"
                placeholder="colleague@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Role */}
          <div className="space-y-2">
            <Label className="text-sm">Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as TeamMember['role'])}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Admin">
                  <div className="flex items-center gap-2">
                    <Shield className="size-3.5 text-emerald-600" />
                    <span>Admin</span>
                    <span className="text-xs text-muted-foreground">— Full access</span>
                  </div>
                </SelectItem>
                <SelectItem value="Member">
                  <div className="flex items-center gap-2">
                    <Users className="size-3.5 text-teal-600" />
                    <span>Member</span>
                    <span className="text-xs text-muted-foreground">— Manage events</span>
                  </div>
                </SelectItem>
                <SelectItem value="Viewer">
                  <div className="flex items-center gap-2">
                    <Eye className="size-3.5 text-slate-500" />
                    <span>Viewer</span>
                    <span className="text-xs text-muted-foreground">— Read only</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleInvite}
            disabled={sending}
            className="text-white bg-emerald-500 hover:bg-emerald-600"
          >
            {sending ? (
              <motion.div
                className="size-4 rounded-full border-2 border-white/30 border-t-white"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <>
                <UserPlus className="size-4 mr-1.5" />
                Send Invite
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Team Members Component ──────────────────────────────────────────────

export function TeamMembers() {
  const [members, setMembers] = useState<TeamMember[]>(initialTeamMembers);
  const [inviteOpen, setInviteOpen] = useState(false);

  const handleInvite = (email: string, role: TeamMember['role']) => {
    const name = email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    const newMember: TeamMember = {
      id: `member-${Date.now()}`,
      name,
      email,
      role,
      avatarUrl: null,
      status: 'offline',
      events: [],
    };
    setMembers((prev) => [...prev, newMember]);
    toast.success(`Invitation sent to ${email}`);
  };

  const handleEditRole = (id: string, newRole: TeamMember['role']) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, role: newRole } : m))
    );
    const member = members.find((m) => m.id === id);
    toast.success(`${member?.name}'s role changed to ${newRole}`);
  };

  const handleRemove = (id: string) => {
    const member = members.find((m) => m.id === id);
    setMembers((prev) => prev.filter((m) => m.id !== id));
    toast.success(`${member?.name} has been removed from the team`);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2.5">
            <div className="size-9 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Users className="size-5 text-white" />
            </div>
            Team
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5 ml-0 sm:ml-12">
            Manage your team members and their roles
          </p>
        </div>

        <Button
          onClick={() => setInviteOpen(true)}
          className="text-white bg-emerald-500 hover:bg-emerald-600 gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 btn-flash transition-all duration-200"
        >
          <UserPlus className="size-4" />
          Invite Member
        </Button>
      </motion.div>

      {/* ── Stats ───────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{members.length}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Total Members</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {members.filter((m) => m.status === 'online').length}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Online Now</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">
              {members.filter((m) => m.role === 'Admin').length}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Admins</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">
              {members.reduce((sum, m) => sum + m.events.length, 0)}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Shared Events</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Team Members Grid ───────────────────────────────────────────── */}
      {members.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {members.map((member, i) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
              >
                <TeamMemberCard
                  member={member}
                  onEditRole={handleEditRole}
                  onRemove={handleRemove}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="border-0 shadow-sm">
            <CardContent className="p-12 text-center">
              <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Users className="size-8 text-muted-foreground/40" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No team members yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Invite your first team member to start collaborating
              </p>
              <Button
                onClick={() => setInviteOpen(true)}
                className="text-white bg-emerald-500 hover:bg-emerald-600 gap-1.5"
              >
                <UserPlus className="size-4" />
                Invite Member
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ── Round Robin Card ────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
      >
        <Card className="overflow-hidden border-0 shadow-lg">
          <div className="h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500" />
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="size-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-md">
                    <Zap className="size-4 text-white" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">Round Robin Scheduling</h3>
                  <Badge className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[10px] font-bold px-2 py-0 border-0 shadow-sm">
                    <Sparkles className="size-2.5 mr-0.5" />
                    COMING SOON
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Automatically distribute bookings across team members based on availability,
                  workload, or custom rules. Ensure fair distribution and prevent double-bookings
                  with intelligent round-robin scheduling.
                </p>
              </div>
              <div className="shrink-0">
                <div className="flex -space-x-2">
                  {members.slice(0, 3).map((m) => (
                    <Avatar key={m.id} className="size-8 border-2 border-background">
                      <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-[10px] font-semibold">
                        {getInitials(m.name)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {members.length > 3 && (
                    <div className="size-8 rounded-full bg-muted flex items-center justify-center border-2 border-background">
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        +{members.length - 3}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Feature preview items */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 dark:from-violet-500/10 dark:to-purple-500/10 dark:border-violet-800/30">
                <ArrowRight className="size-3.5 text-violet-500 shrink-0" />
                <span className="text-xs font-medium text-violet-700 dark:text-violet-300">Auto-distribute bookings</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-gradient-to-br from-purple-50 to-fuchsia-50 border border-purple-100 dark:from-purple-500/10 dark:to-fuchsia-500/10 dark:border-purple-800/30">
                <ArrowRight className="size-3.5 text-purple-500 shrink-0" />
                <span className="text-xs font-medium text-purple-700 dark:text-purple-300">Workload balancing</span>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-gradient-to-br from-fuchsia-50 to-pink-50 border border-fuchsia-100 dark:from-fuchsia-500/10 dark:to-pink-500/10 dark:border-fuchsia-800/30">
                <ArrowRight className="size-3.5 text-fuchsia-500 shrink-0" />
                <span className="text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300">Custom routing rules</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Invite Dialog ───────────────────────────────────────────────── */}
      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onInvite={handleInvite}
      />
    </div>
  );
}
