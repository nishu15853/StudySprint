import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Check,
  Database,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useSubjects } from '@/hooks/useSubjects';
import { productivityService } from '@/services/productivityService';
import { roomService } from '@/services/roomService';
import type {
  PersonalTask,
  PersonalTaskPriority,
  PersonalTaskStatus,
} from '@/types/productivity';
import type { SharedTask } from '@/types/room';
import { cn } from '@/utils/cn';
import { formatShortDate } from '@/utils/date';

type TaskView = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed' | 'assigned';

const PRIORITY_TONE: Record<PersonalTaskPriority, 'neutral' | 'primary' | 'warning'> = {
  low: 'neutral',
  medium: 'primary',
  high: 'warning',
};

const VIEWS: Array<{ id: TaskView; label: string }> = [
  { id: 'all', label: 'All Tasks' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'completed', label: 'Completed' },
  { id: 'assigned', label: 'Assigned to Me' },
];

export function TasksPage() {
  const { status } = useAuth();
  const { subjects } = useSubjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = status === 'authenticated';

  const paramView = searchParams.get('view');
  const [view, setView] = useState<TaskView>(
    paramView === 'assigned' ? 'assigned' : 'all',
  );
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [assignedTasks, setAssignedTasks] = useState<SharedTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PersonalTaskPriority>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PersonalTaskStatus>('all');
  const [sortByDeadline, setSortByDeadline] = useState(true);

  // Form modal/panel
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalTask | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [priority, setPriority] = useState<PersonalTaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [taskStatus, setTaskStatus] = useState<PersonalTaskStatus>('todo');
  const [saving, setSaving] = useState(false);

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const subjectTopics = useMemo(() => {
    if (!selectedSubject) return [];
    return selectedSubject.units.flatMap((u) =>
      u.topics.map((t) => ({ id: t.id, label: `Unit ${u.number} · ${t.title}` })),
    );
  }, [selectedSubject]);

  const loadAll = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const [personalList, collab] = await Promise.all([
        productivityService.listTasks({ sort: sortByDeadline ? 'deadline' : undefined }),
        roomService.getDashboardSummary(),
      ]);
      setTasks(personalList);
      setAssignedTasks(collab.assignedTasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load tasks.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, sortByDeadline]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (searchParams.get('view') === 'assigned') {
      setView('assigned');
    } else if (!searchParams.get('view') && view === 'assigned') {
      setView('all');
    }
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setTitle('');
      setDescription('');
      setSubjectId('');
      setTopicId('');
      setPriority('medium');
      setDueDate('');
      setTaskStatus('todo');
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, view]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setSubjectId('');
    setTopicId('');
    setPriority('medium');
    setDueDate('');
    setTaskStatus('todo');
    setFormOpen(true);
  };

  const openEdit = (task: PersonalTask) => {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description);
    setSubjectId(task.subjectId ?? '');
    setTopicId(task.topicId ?? '');
    setPriority(task.priority);
    setDueDate(task.dueDate ?? '');
    setTaskStatus(task.status);
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        subjectId: subjectId || null,
        topicId: topicId || null,
        priority,
        dueDate: dueDate || null,
        status: taskStatus,
      };
      if (editing) await productivityService.updateTask(editing.id, payload);
      else await productivityService.createTask(payload);
      setFormOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDone = async (task: PersonalTask) => {
    setError(null);
    try {
      const nextStatus: PersonalTaskStatus = task.status === 'completed' ? 'todo' : 'completed';
      await productivityService.updateTask(task.id, { status: nextStatus });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update task status.');
    }
  };

  const handleDelete = async (task: PersonalTask) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    setError(null);
    try {
      await productivityService.deleteTask(task.id);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete task.');
    }
  };

  const todayISO = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  const visiblePersonal = useMemo(() => {
    return tasks
      .filter((t) => {
        if (view === 'today' && !(t.dueDate === todayISO && t.status !== 'completed')) return false;
        if (view === 'upcoming' && !(t.dueDate && t.dueDate > todayISO && t.status !== 'completed')) return false;
        if (view === 'overdue' && !t.isOverdue) return false;
        if (view === 'completed' && t.status !== 'completed') return false;
        if (subjectFilter !== 'all' && t.subjectId !== subjectFilter) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.subjectName.toLowerCase().includes(q) ||
            t.topicTitle.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (!sortByDeadline) return b.updatedAt.localeCompare(a.updatedAt);
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, view, todayISO, subjectFilter, priorityFilter, statusFilter, search, sortByDeadline]);

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--text-main)]">Personal Tasks</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
          Sign in to manage personal tasks synced to MongoDB alongside tasks assigned to you in
          Study Rooms. In Guest Mode, use the quick Revision Tracker on the Dashboard.
        </p>
        <Link to="/login" className="mt-5 inline-flex">
          <Button>Sign in</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-main)]">Tasks</h1>
            <Badge tone="success">
              <Database className="h-3 w-3" aria-hidden="true" />
              MongoDB synced
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Manage personal assignments separately from collaborative Study Room tasks.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Task
        </Button>
      </div>

      {/* View tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-[var(--surface-subtle)] p-1">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setView(v.id)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer',
              view === v.id
                ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]',
            )}
          >
            {v.label}
            {v.id === 'assigned' && assignedTasks.length > 0 ? ` (${assignedTasks.length})` : ''}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Create / Edit panel */}
      {formOpen && (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-[var(--text-main)]">
            {editing ? 'Edit Personal Task' : 'New Personal Task'}
          </h2>
          <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="pt-title" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Title *
              </label>
              <input
                id="pt-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Complete Dijkstra dry-run sheet"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div className="sm:col-span-2">
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes or details"
                aria-label="Task description"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] p-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="pt-subj" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Subject
              </label>
              <select
                id="pt-subj"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setTopicId('');
                }}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              >
                <option value="">No subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pt-topic" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Related topic
              </label>
              <select
                id="pt-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                disabled={!selectedSubject}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] disabled:opacity-50"
              >
                <option value="">No specific topic</option>
                {subjectTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pt-due" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Due date
              </label>
              <input
                id="pt-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="pt-priority" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Priority
                </label>
                <select
                  id="pt-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PersonalTaskPriority)}
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-2 text-sm text-[var(--text-main)]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label htmlFor="pt-status" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Status
                </label>
                <select
                  id="pt-status"
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as PersonalTaskStatus)}
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-2 text-sm text-[var(--text-main)]"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1 sm:col-span-2">
              <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {editing ? 'Save Changes' : 'Create Task'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Assigned to Me (live collaborative room tasks — NOT duplicated in personal DB) */}
      {view === 'assigned' ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Users className="h-3.5 w-3.5 text-[#6C5CE7]" aria-hidden="true" />
            <span>
              Live view of pending tasks assigned to you across Study Rooms (stored inside each
              room, never duplicated into personal tasks).
            </span>
          </div>
          {assignedTasks.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
              No pending collaborative tasks assigned to you right now.
            </Card>
          ) : (
            <div className="space-y-2.5">
              {assignedTasks.map((task) => (
                <Card key={task.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="primary">Study Room</Badge>
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {task.roomName}
                      </span>
                      <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[var(--text-main)]">{task.title}</p>
                    {task.dueDate && (
                      <p className={cn('mt-0.5 text-xs', task.isOverdue ? 'font-semibold text-rose-600' : 'text-[var(--text-muted)]')}>
                        Due {formatShortDate(task.dueDate)}
                        {task.isOverdue ? ' · Overdue' : ''}
                      </p>
                    )}
                  </div>
                  <Link to={`/rooms/${task.roomId}`}>
                    <Button size="sm" variant="outline">
                      Open Room
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search personal tasks…"
                className="h-9 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-9 pr-3 text-xs text-[var(--text-main)]"
              />
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
            >
              <option value="all">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
              aria-label="Filter by priority"
              className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
            >
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              aria-label="Filter by status"
              className="h-9 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
            >
              <option value="all">All statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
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

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
              Loading tasks…
            </div>
          ) : visiblePersonal.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
              No personal tasks match this view. Click <strong>Add Task</strong> to create one.
            </Card>
          ) : (
            <ul className="space-y-2.5">
              {visiblePersonal.map((task) => (
                <li key={task.id}>
                  <Card className={cn('flex items-start gap-3 p-4', task.isOverdue && 'border-rose-500/40')}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.status === 'completed'}
                      aria-label={task.status === 'completed' ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      onClick={() => void handleToggleDone(task)}
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                        task.status === 'completed'
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : 'border-slate-300 bg-[var(--surface-card)]',
                      )}
                    >
                      {task.status === 'completed' && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'text-sm font-semibold',
                            task.status === 'completed'
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-main)]',
                          )}
                        >
                          {task.title}
                        </span>
                        <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                        {task.status === 'in_progress' && <Badge tone="primary">In Progress</Badge>}
                        {task.subjectName && (
                          <Badge tone="neutral">{task.subjectName}</Badge>
                        )}
                      </div>
                      {task.description && (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">{task.description}</p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                        {task.dueDate && (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1',
                              task.isOverdue && 'font-semibold text-rose-600',
                            )}
                          >
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {task.dueDate}
                            {task.isOverdue ? ' · Overdue' : ''}
                          </span>
                        )}
                        {task.topicTitle && <span>Topic: {task.topicTitle}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {task.status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => void handleToggleDone(task)}
                          title="Reopen task"
                          aria-label={`Reopen ${task.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(task)}
                        aria-label={`Edit ${task.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(task)}
                        aria-label={`Delete ${task.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
