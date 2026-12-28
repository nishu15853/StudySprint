import { useState, type FormEvent } from 'react';
import { AlertCircle, Calendar, Plus, Search, Trash2, User } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { roomService } from '@/services/roomService';
import type {
  RoomMember,
  SharedTask,
  SharedTaskPriority,
  SharedTaskStatus,
} from '@/types/room';
import { cn } from '@/utils/cn';
import { formatShortDate } from '@/utils/date';

interface RoomTasksTabProps {
  roomId: string;
  currentUserId: string;
  isOwner: boolean;
  members: RoomMember[];
  tasks: SharedTask[];
  onRefresh: () => Promise<void>;
}

const COLUMNS: Array<{ id: SharedTaskStatus; label: string }> = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
];

const PRIORITY_TONE: Record<SharedTaskPriority, 'neutral' | 'primary' | 'warning'> = {
  low: 'neutral',
  medium: 'primary',
  high: 'warning',
};

export function RoomTasksTab({
  roomId,
  currentUserId,
  isOwner,
  members,
  tasks,
  onRefresh,
}: RoomTasksTabProps) {
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'overdue'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | SharedTaskPriority>('all');
  const [search, setSearch] = useState('');
  const [sortByDeadline, setSortByDeadline] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [relatedTopic, setRelatedTopic] = useState('');
  const [priority, setPriority] = useState<SharedTaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = tasks
    .filter((task) => {
      if (scope === 'mine' && task.assignedTo?.id !== currentUserId) return false;
      if (statusFilter === 'completed' && task.status !== 'completed') return false;
      if (statusFilter === 'pending' && task.status === 'completed') return false;
      if (statusFilter === 'overdue' && !task.isOverdue) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          task.relatedTopic.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (!sortByDeadline) return b.createdAt.localeCompare(a.createdAt);
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    setCreating(true);
    try {
      await roomService.createTask(roomId, {
        title: title.trim(),
        description: description.trim(),
        assignedTo: assignedTo || null,
        relatedTopic: relatedTopic.trim(),
        priority,
        dueDate: dueDate || null,
      });
      setTitle('');
      setDescription('');
      setAssignedTo('');
      setRelatedTopic('');
      setDueDate('');
      setPriority('medium');
      setShowCreate(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create task.');
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (taskId: string, status: SharedTaskStatus) => {
    setError(null);
    try {
      await roomService.updateTask(roomId, taskId, { status });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update task status.');
    }
  };

  const handleReassign = async (taskId: string, nextUserId: string) => {
    setError(null);
    try {
      await roomService.updateTask(roomId, taskId, { assignedTo: nextUserId || null });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reassign task.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[var(--surface-subtle)] p-1">
            {(['all', 'mine'] as const).map((val) => (
              <button
                key={val}
                type="button"
                aria-pressed={scope === val}
                onClick={() => setScope(val)}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer',
                  scope === val
                    ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]',
                )}
              >
                {val === 'all' ? 'All Tasks' : 'My Tasks'}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            aria-label="Filter tasks by status"
            className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
            aria-label="Filter tasks by priority"
            className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={sortByDeadline}
              onChange={(e) => setSortByDeadline(e.target.checked)}
              className="accent-[#6C5CE7]"
            />
            Sort by deadline
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks…"
              className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-8 pr-3 text-xs text-[var(--text-main)]"
            />
          </div>
          {isOwner && (
            <Button size="sm" onClick={() => setShowCreate((v) => !v)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Task
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {showCreate && isOwner && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="stask-title" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Task title *
              </label>
              <input
                id="stask-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Solve Graph Coloring PYQs"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div className="sm:col-span-2">
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description or instructions"
                aria-label="Task description"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="stask-assignee" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Assign to member
              </label>
              <select
                id="stask-assignee"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stask-due" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Due date
              </label>
              <input
                id="stask-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="stask-priority" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Priority
              </label>
              <select
                id="stask-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as SharedTaskPriority)}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="stask-topic" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Related topic
              </label>
              <input
                id="stask-topic"
                value={relatedTopic}
                onChange={(e) => setRelatedTopic(e.target.value)}
                placeholder="Optional topic label"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1 sm:col-span-2">
              <Button variant="ghost" size="sm" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={creating}>
                {creating ? 'Creating…' : 'Create Task'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* 3-Column Accessible Kanban Board */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colTasks = filtered.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className="flex flex-col rounded-2xl border border-[var(--border-color)] bg-[var(--surface-subtle)]/40 p-3"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-main)]">
                  {col.label}
                </h3>
                <Badge tone="neutral">{colTasks.length}</Badge>
              </div>

              {colTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-color)] px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                  No tasks
                </p>
              ) : (
                <div className="space-y-2.5">
                  {colTasks.map((task) => {
                    const canChangeStatus = isOwner || task.assignedTo?.id === currentUserId;
                    return (
                      <Card key={task.id} className={cn('p-3.5', task.isOverdue && 'border-rose-500/40')}>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold leading-snug text-[var(--text-main)]">
                            {task.title}
                          </h4>
                          <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                        </div>

                        {task.relatedTopic && (
                          <p className="mt-1 text-[11px] font-medium text-[#6C5CE7]">
                            {task.relatedTopic}
                          </p>
                        )}
                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3 w-3" aria-hidden="true" />
                            {task.assignedTo ? task.assignedTo.name : 'Unassigned'}
                          </span>
                          {task.dueDate && (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1',
                                task.isOverdue && 'font-semibold text-rose-600',
                              )}
                            >
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              {formatShortDate(task.dueDate)}
                              {task.isOverdue ? ' · Overdue' : ''}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-color)] pt-2.5">
                          {canChangeStatus && (
                            <select
                              value={task.status}
                              aria-label={`Change status for ${task.title}`}
                              onChange={(e) =>
                                void handleStatusChange(task.id, e.target.value as SharedTaskStatus)
                              }
                              className="h-7 flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2 text-[11px] font-medium text-[var(--text-main)]"
                            >
                              <option value="todo">To Do</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                          )}

                          {isOwner && (
                            <>
                              <select
                                value={task.assignedTo?.id ?? ''}
                                aria-label={`Assign ${task.title}`}
                                onChange={(e) => void handleReassign(task.id, e.target.value)}
                                className="h-7 rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-1.5 text-[11px] text-[var(--text-main)]"
                              >
                                <option value="">Unassigned</option>
                                {members.map((m) => (
                                  <option key={m.userId} value={m.userId}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                aria-label={`Delete task ${task.title}`}
                                onClick={async () => {
                                  if (!window.confirm(`Delete task "${task.title}"?`)) return;
                                  await roomService.deleteTask(roomId, task.id);
                                  await onRefresh();
                                }}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
