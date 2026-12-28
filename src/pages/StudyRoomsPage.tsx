import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Crown,
  KeyRound,
  Loader2,
  LogIn,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { JoinRoomModal } from '@/components/rooms/JoinRoomModal';
import { RoomFormModal } from '@/components/rooms/RoomFormModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { roomService } from '@/services/roomService';
import type { RoomSummary } from '@/types/room';

function RoomCard({ room }: { room: RoomSummary }) {
  return (
    <Card className="flex flex-col p-5 transition-colors hover:border-[#6C5CE7]/35">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: room.color }}
            aria-hidden="true"
          />
          <span className="truncate text-xs font-medium text-[var(--text-muted)]">
            {room.subject || room.course || 'Study group'}
          </span>
        </div>
        <Badge tone={room.userRole === 'OWNER' ? 'primary' : 'neutral'}>
          {room.userRole === 'OWNER' && <Crown className="h-3 w-3" aria-hidden="true" />}
          {room.userRole}
        </Badge>
      </div>

      <h3 className="mt-2.5 truncate text-base font-semibold text-[var(--text-main)]">
        <Link to={`/rooms/${room.id}`} className="hover:text-[#6C5CE7] transition-colors">
          {room.name}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
        {room.description || 'Collaborative study room'}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-subtle)]/60 p-2.5 text-center text-xs">
        <div>
          <p className="font-semibold tabular-nums text-[var(--text-main)]">{room.memberCount}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Members</p>
        </div>
        <div>
          <p className="font-semibold tabular-nums text-amber-600">
            {room.pendingTasks}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Pending</p>
        </div>
        <div>
          <p className="font-semibold tabular-nums text-emerald-600">
            {room.completedTasks}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Done</p>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
          <span>Task progress</span>
          <span className="font-semibold tabular-nums text-[var(--text-main)]">
            {room.progressPercent}%
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${room.progressPercent}%`, backgroundColor: room.color }}
          />
        </div>
      </div>

      <div className="mt-4 flex justify-end border-t border-[var(--border-color)] pt-3">
        <Link
          to={`/rooms/${room.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C5CE7] hover:underline"
        >
          Open Room
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

export function StudyRoomsPage() {
  const { status, exitGuestMode } = useAuth();
  const navigate = useNavigate();
  const isAuthenticated = status === 'authenticated';

  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const loadRooms = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const list = await roomService.listRooms(search);
      setRooms(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load study rooms.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, search]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const ownedRooms = useMemo(() => rooms.filter((r) => r.userRole === 'OWNER'), [rooms]);
  const joinedRooms = useMemo(() => rooms.filter((r) => r.userRole === 'MEMBER'), [rooms]);

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center sm:p-12">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
          <Users className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-[var(--text-main)]">
          Sign in to use Study Rooms
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
          Collaborative study rooms, invitation codes, shared syllabi, and task boards require an
          authenticated StudySprint account backed by MongoDB.
        </p>
        <Button
          className="mt-6"
          onClick={() => {
            exitGuestMode();
            navigate('/login');
          }}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Sign in or register
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-main)]">Study Rooms</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Collaborate with classmates on shared syllabi, tasks, deadlines, and curated resources.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setJoinOpen(true)}>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Join Room
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Room
          </Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search rooms by name, subject, or course…"
          aria-label="Search study rooms"
          className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-9 pr-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
        />
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
          Loading rooms…
        </div>
      ) : rooms.length === 0 ? (
        <Card className="p-8 text-center sm:p-12">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
            <Users className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[var(--text-main)]">
            {search.trim() ? 'No matching rooms found' : 'No study rooms yet'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-muted)]">
            {search.trim()
              ? 'Try another search term or clear your query.'
              : 'Create a private room to invite classmates, or join an existing group with an invitation code.'}
          </p>
          {!search.trim() && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Room
              </Button>
              <Button variant="outline" onClick={() => setJoinOpen(true)}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Join with Code
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Rooms created by me ({ownedRooms.length})
            </h2>
            {ownedRooms.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-color)] px-4 py-6 text-sm text-[var(--text-muted)]">
                You haven’t created a study room yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {ownedRooms.map((room) => (
                  <RoomCard key={room.id} room={room} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Rooms I have joined ({joinedRooms.length})
            </h2>
            {joinedRooms.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-color)] px-4 py-6 text-sm text-[var(--text-muted)]">
                You haven’t joined any rooms yet. Use an invite code to join a classmate’s room.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {joinedRooms.map((room) => (
                  <RoomCard key={room.id} room={room} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <RoomFormModal
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSubmit={async (payload) => {
          const created = await roomService.createRoom(payload);
          navigate(`/rooms/${created.id}`);
        }}
      />

      <JoinRoomModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoin={async (inviteCode) => {
          const joined = await roomService.joinRoom(inviteCode);
          navigate(`/rooms/${joined.id}`);
        }}
      />
    </div>
  );
}
