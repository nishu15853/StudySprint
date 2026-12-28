import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  Copy,
  Crown,
  Loader2,
  LogOut,
  Pencil,
  RefreshCw,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import { RoomFormModal } from '@/components/rooms/RoomFormModal';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RoomResourcesTab } from '@/features/rooms/RoomResourcesTab';
import { RoomSyllabusTab } from '@/features/rooms/RoomSyllabusTab';
import { RoomTasksTab } from '@/features/rooms/RoomTasksTab';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { roomService } from '@/services/roomService';
import type {
  RoomActivity,
  RoomDetail,
  RoomMember,
  SharedResource,
  SharedSyllabusView,
  SharedTask,
} from '@/types/room';
import { cn } from '@/utils/cn';
import { formatRelativeTime, formatShortDate } from '@/utils/date';

type RoomTab = 'overview' | 'syllabus' | 'tasks' | 'resources' | 'members' | 'activity';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function RoomDetailPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<RoomTab>('overview');
  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [syllabus, setSyllabus] = useState<SharedSyllabusView | null>(null);
  const [tasks, setTasks] = useState<SharedTask[]>([]);
  const [resources, setResources] = useState<SharedResource[]>([]);
  const [activity, setActivity] = useState<RoomActivity[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!roomId) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [roomData, membersData, syllabusData, tasksData, resourcesData, activityData] =
          await Promise.all([
            roomService.getRoom(roomId),
            roomService.listMembers(roomId),
            roomService.getSyllabus(roomId),
            roomService.listTasks(roomId),
            roomService.listResources(roomId),
            roomService.listActivity(roomId),
          ]);
        setRoom(roomData);
        setMembers(membersData);
        setSyllabus(syllabusData);
        setTasks(tasksData);
        setResources(resourcesData);
        setActivity(activityData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Study room not found or access denied.');
        setRoom(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [roomId],
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--text-muted)]">
        <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
        Loading study room…
      </div>
    );
  }

  if (!room || !user) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-lg font-semibold text-[var(--text-main)]">
          Study room unavailable
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          {error ?? 'This room does not exist or you are not a member.'}
        </p>
        <Link to="/rooms" className="mt-5 inline-flex">
          <Button variant="outline">Back to Study Rooms</Button>
        </Link>
      </Card>
    );
  }

  const isOwner = room.userRole === 'OWNER';

  const handleCopyInvite = async () => {
    if (!room.inviteCode) return;
    try {
      await navigator.clipboard.writeText(room.inviteCode);
      setCopied(true);
      showToast('Invitation code copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy automatically — copy the code manually.', 'error');
    }
  };

  const handleRegenerateCode = async () => {
    if (!window.confirm('Regenerate invitation code? The previous code will stop working immediately.')) return;
    setError(null);
    try {
      const res = await roomService.regenerateCode(room.id);
      setRoom((prev) =>
        prev ? { ...prev, inviteCode: res.inviteCode, inviteCodeExpiresAt: res.inviteCodeExpiresAt } : prev,
      );
      await loadAll(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not regenerate invitation code.');
    }
  };

  const handleDeleteRoom = async () => {
    if (!window.confirm(`Permanently delete "${room.name}" and all its tasks, syllabus, and resources?`)) return;
    setError(null);
    try {
      await roomService.deleteRoom(room.id);
      navigate('/rooms', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete study room.');
    }
  };

  const handleLeaveRoom = async () => {
    if (!window.confirm(`Leave "${room.name}"? Your pending assigned tasks will be unassigned.`)) return;
    setError(null);
    try {
      await roomService.leaveRoom(room.id);
      navigate('/rooms', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not leave study room.');
    }
  };

  const TABS: Array<{ id: RoomTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'syllabus', label: 'Shared Syllabus' },
    { id: 'tasks', label: `Tasks (${room.totalTasks})` },
    { id: 'resources', label: `Resources (${resources.length})` },
    { id: 'members', label: `Members (${members.length})` },
    { id: 'activity', label: 'Activity' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/rooms"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Study Rooms
        </Link>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadAll(true)}
          disabled={refreshing}
        >
          <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {/* Room Header */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: room.color }}
                aria-hidden="true"
              />
              {room.subject && <Badge tone="neutral">{room.subject}</Badge>}
              {room.semester && <Badge tone="neutral">{room.semester}</Badge>}
              <Badge tone={isOwner ? 'primary' : 'neutral'}>
                {isOwner && <Crown className="h-3 w-3" aria-hidden="true" />}
                {room.userRole}
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[var(--text-main)]">{room.name}</h1>
            {room.description && (
              <p className="mt-1 max-w-2xl text-sm text-[var(--text-muted)]">{room.description}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {isOwner ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Room
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => void handleDeleteRoom()}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete Room
                  </Button>
                </>
              ) : (
                <Button variant="danger" size="sm" onClick={() => void handleLeaveRoom()}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Leave Room
                </Button>
              )}
            </div>
          </div>

          {/* Invite code box (OWNER ONLY) */}
          {isOwner && room.inviteCode && (
            <div className="rounded-xl border border-[#6C5CE7]/25 bg-[#6C5CE7]/6 p-4 lg:min-w-[260px]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6C5CE7]">
                Invitation code (Owner only)
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="font-mono text-lg font-bold tracking-widest text-[var(--text-main)]">
                  {room.inviteCode}
                </span>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => void handleCopyInvite()}>
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Regenerate invite code"
                    aria-label="Regenerate invite code"
                    onClick={() => void handleRegenerateCode()}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {room.inviteCodeExpiresAt && (
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  Expires {formatShortDate(room.inviteCodeExpiresAt)}
                </p>
              )}
            </div>
          )}
        </div>
      </Card>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Study room sections"
        className="flex gap-1 overflow-x-auto rounded-xl bg-[var(--surface-subtle)] p-1"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
              tab === item.id
                ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Members</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
                {room.memberCount}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Total tasks</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
                {room.totalTasks}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Completed</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600">
                {room.completedTasks}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Pending</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600">
                {room.pendingTasks}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[var(--text-muted)]">Overdue</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600">
                {room.overdueTasks}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[var(--text-main)]">Overall task progress</h2>
              <div className="mt-4 flex items-center gap-4">
                <ProgressRing value={room.progressPercent} size={78} strokeWidth={7} label="Room task progress" />
                <div className="text-xs text-[var(--text-muted)]">
                  <p className="text-sm font-semibold text-[var(--text-main)]">
                    {room.completedTasks} / {room.totalTasks} tasks done
                  </p>
                  <p className="mt-1">Click Refresh above to pull updates from other members.</p>
                </div>
              </div>
              <div className="mt-4 flex -space-x-2">
                {room.membersPreview.slice(0, 6).map((m) => (
                  <span
                    key={m.userId}
                    title={`${m.name} (${m.role})`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--surface-card)] bg-[#6C5CE7] text-[10px] font-bold text-white"
                  >
                    {initials(m.name)}
                  </span>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-main)]">Upcoming deadlines</h2>
              </div>
              {room.upcomingDeadlines.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--text-muted)]">No upcoming task deadlines.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {room.upcomingDeadlines.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)]/60 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[var(--text-main)]">{t.title}</span>
                      <Badge tone={t.isOverdue ? 'warning' : 'neutral'}>
                        {t.dueDate ? formatShortDate(t.dueDate) : 'TBD'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-main)]">Recent activity</h2>
              </div>
              {room.recentActivity.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--text-muted)]">No activity yet.</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {room.recentActivity.slice(0, 5).map((item) => (
                    <li key={item.id} className="text-xs">
                      <p className="text-[var(--text-main)]">
                        <strong className="font-semibold">{item.actorName}</strong> {item.message}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* SHARED SYLLABUS TAB */}
      {tab === 'syllabus' && (
        <RoomSyllabusTab
          roomId={room.id}
          isOwner={isOwner}
          syllabus={syllabus}
          onUpdate={(next) => setSyllabus(next)}
        />
      )}

      {/* TASKS TAB */}
      {tab === 'tasks' && (
        <RoomTasksTab
          roomId={room.id}
          currentUserId={user.id}
          isOwner={isOwner}
          members={members}
          tasks={tasks}
          onRefresh={() => loadAll(true)}
        />
      )}

      {/* RESOURCES TAB */}
      {tab === 'resources' && (
        <RoomResourcesTab
          roomId={room.id}
          currentUserId={user.id}
          isOwner={isOwner}
          resources={resources}
          onRefresh={() => loadAll(true)}
        />
      )}

      {/* MEMBERS TAB */}
      {tab === 'members' && (
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              Members ({members.length})
            </h2>
          </div>
          <ul className="mt-4 divide-y divide-[var(--border-color)]">
            {members.map((member) => (
              <li key={member.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6C5CE7]/12 text-xs font-bold text-[#6C5CE7]">
                    {initials(member.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-main)]">
                      {member.name} {member.userId === user.id ? '(You)' : ''}
                    </p>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {member.email} · Joined {formatShortDate(member.joinedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={member.role === 'OWNER' ? 'primary' : 'neutral'}>
                    {member.role}
                  </Badge>
                  {isOwner && member.role !== 'OWNER' && (
                    <button
                      type="button"
                      aria-label={`Remove ${member.name}`}
                      onClick={async () => {
                        if (!window.confirm(`Remove ${member.name} from this room?`)) return;
                        setError(null);
                        try {
                          await roomService.removeMember(room.id, member.userId);
                          await loadAll(true);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Could not remove member.');
                        }
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                    >
                      <UserMinus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* ACTIVITY TAB */}
      {tab === 'activity' && (
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-main)]">Activity history</h2>
          </div>
          {activity.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--text-muted)]">No recorded activity yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {activity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/50 px-3.5 py-2.5 text-sm"
                >
                  <p className="text-[var(--text-main)]">
                    <strong className="font-semibold">{item.actorName}</strong> {item.message}
                  </p>
                  <span className="shrink-0 text-xs text-[var(--text-muted)]">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <RoomFormModal
        open={editOpen}
        mode="edit"
        initialRoom={room}
        onClose={() => setEditOpen(false)}
        onSubmit={async (payload) => {
          const updated = await roomService.updateRoom(room.id, payload);
          setRoom(updated);
          await loadAll(true);
        }}
      />
    </div>
  );
}
