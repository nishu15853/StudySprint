import { Link } from 'react-router-dom';
import { AlertCircle, Check, Clock, Play, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Examination, PersonalTask } from '@/types/productivity';
import type { SharedTask } from '@/types/room';
import { cn } from '@/utils/cn';
import { formatShortDate, toLocalDateKey } from '@/utils/date';

interface StudyPlanRow {
  id: string;
  title: string;
  subjectLabel: string;
  subjectColor: string;
  subjectId?: string | null;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  completed: boolean;
  isOverdue: boolean;
  isShared: boolean;
  roomId?: string;
}

interface TodaysStudyPlanProps {
  personalTasks: PersonalTask[];
  assignedTasks: SharedTask[];
  nextExam?: Examination;
  isAuthenticated: boolean;
  onTogglePersonalTask: (task: PersonalTask) => Promise<void>;
  onToggleSharedTask: (task: SharedTask) => Promise<void>;
}

const PRIORITY_STYLE: Record<'low' | 'medium' | 'high', string> = {
  low: 'bg-slate-500/10 text-slate-600',
  medium: 'bg-[#6C5CE7]/10 text-[#5B4BD6]',
  high: 'bg-amber-500/15 text-amber-700',
};

export function TodaysStudyPlan({
  personalTasks,
  assignedTasks,
  nextExam,
  isAuthenticated,
  onTogglePersonalTask,
  onToggleSharedTask,
}: TodaysStudyPlanProps) {
  const todayKey = toLocalDateKey(new Date());

  const personalToday = personalTasks.filter(
    (t) => t.dueDate && toLocalDateKey(t.dueDate) === todayKey,
  );
  const personalOverdue = personalTasks.filter(
    (t) => t.status !== 'completed' && t.isOverdue && (!t.dueDate || toLocalDateKey(t.dueDate) !== todayKey),
  );

  const sharedToday = assignedTasks.filter(
    (t) => t.dueDate && toLocalDateKey(t.dueDate) === todayKey,
  );
  const sharedOverdue = assignedTasks.filter(
    (t) => t.status !== 'completed' && t.isOverdue && (!t.dueDate || toLocalDateKey(t.dueDate) !== todayKey),
  );

  const mapPersonal = (t: PersonalTask): StudyPlanRow => ({
    id: `p_${t.id}`,
    title: t.title,
    subjectLabel: t.subjectName || 'Personal',
    subjectColor: t.subjectColor || '#6C5CE7',
    subjectId: t.subjectId,
    priority: t.priority,
    dueDate: t.dueDate,
    completed: t.status === 'completed',
    isOverdue: t.isOverdue,
    isShared: false,
  });

  const mapShared = (t: SharedTask): StudyPlanRow => ({
    id: `s_${t.id}`,
    title: t.title,
    subjectLabel: t.roomName || t.relatedSubject || 'Shared Room',
    subjectColor: '#0EA5E9',
    priority: t.priority,
    dueDate: t.dueDate,
    completed: t.status === 'completed',
    isOverdue: t.isOverdue,
    isShared: true,
    roomId: t.roomId,
  });

  const todayRows = [...personalToday.map(mapPersonal), ...sharedToday.map(mapShared)];
  const overdueRows = [...personalOverdue.map(mapPersonal), ...sharedOverdue.map(mapShared)];

  // If user has upcoming pending tasks but none dated exactly today, show them only in a clear empty-today notice
  const allRowsCount = todayRows.length + overdueRows.length;
  const completedTodayCount = todayRows.filter((r) => r.completed).length;
  const todayPct = todayRows.length > 0 ? Math.round((completedTodayCount / todayRows.length) * 100) : 0;

  // Enforce max 5 visible items initially (prioritizing overdue first, then today)
  const visibleOverdue = overdueRows.slice(0, 2);
  const remainingSlots = Math.max(0, 5 - visibleOverdue.length);
  const visibleToday = todayRows.slice(0, remainingSlots);

  const handleToggle = (row: StudyPlanRow) => {
    if (row.isShared) {
      const target = assignedTasks.find((t) => `s_${t.id}` === row.id);
      if (target) void onToggleSharedTask(target);
    } else {
      const target = personalTasks.find((t) => `p_${t.id}` === row.id);
      if (target) void onTogglePersonalTask(target);
    }
  };

  const renderRow = (row: StudyPlanRow) => (
    <li
      key={row.id}
      className={cn(
        'flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors',
        row.isOverdue && !row.completed
          ? 'border-rose-500/30 bg-rose-500/[0.04]'
          : 'border-[var(--border-color)] bg-[var(--surface-bg)]/45 hover:border-[#6C5CE7]/35',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={row.completed}
        aria-label={row.completed ? `Reopen ${row.title}` : `Complete ${row.title}`}
        onClick={() => handleToggle(row)}
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
          row.completed
            ? 'border-[#6C5CE7] bg-[#6C5CE7] text-white'
            : 'border-slate-300 bg-[var(--surface-card)] hover:border-[#6C5CE7]',
        )}
      >
        {row.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'truncate text-sm font-medium',
              row.completed ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-main)]',
            )}
          >
            {row.title}
          </span>
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: `${row.subjectColor}1A`,
              color: row.subjectColor,
            }}
          >
            {row.isShared && <Users className="h-2.5 w-2.5" aria-hidden="true" />}
            {row.subjectLabel}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            'hidden rounded-md px-1.5 py-0.5 text-[10px] font-semibold capitalize sm:inline-flex',
            PRIORITY_STYLE[row.priority],
          )}
        >
          {row.priority}
        </span>

        {row.dueDate && (
          <span
            className={cn(
              'hidden items-center gap-1 text-[11px] font-medium tabular-nums md:inline-flex',
              row.isOverdue && !row.completed
                ? 'text-rose-600'
                : 'text-[var(--text-muted)]',
            )}
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            {formatShortDate(row.dueDate)}
          </span>
        )}

        <Link
          to={
            row.isShared && row.roomId
              ? `/rooms/${row.roomId}`
              : `/focus${row.subjectId ? `?subjectId=${encodeURIComponent(row.subjectId)}` : ''}`
          }
          title={row.isShared ? 'Open study room' : 'Start focus session'}
          aria-label={row.isShared ? `Open room for ${row.title}` : `Start focus for ${row.title}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)] text-[#6C5CE7] transition-colors hover:border-[#6C5CE7]/40 hover:bg-[#6C5CE7]/10"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </li>
  );

  return (
    <Card className="flex h-full flex-col rounded-[20px] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-main)]">Today’s Study Plan</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {todayRows.length > 0
              ? `${completedTodayCount} of ${todayRows.length} scheduled for today completed`
              : isAuthenticated
                ? 'No tasks due today yet'
                : 'Sign in to plan synced daily tasks'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/tasks"
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[#6C5CE7]"
          >
            View all
          </Link>
          <Link to="/tasks?new=1">
            <Button variant="secondary" size="sm" className="h-8 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add task
            </Button>
          </Link>
        </div>
      </div>

      {/* Daily progress bar */}
      {todayRows.length > 0 && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="h-full rounded-full bg-[#6C5CE7] transition-[width] duration-300"
            style={{ width: `${todayPct}%` }}
          />
        </div>
      )}

      {/* Body */}
      <div className="mt-4 flex-1 space-y-4">
        {allRowsCount === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-color)] px-5 py-10 text-center">
            <p className="text-sm font-medium text-[var(--text-main)]">
              Your study plan for today is clear
            </p>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-muted)]">
              Schedule personal or revision tasks with today’s deadline to track your daily progress here.
            </p>
            <Link to="/tasks?new=1" className="mt-4">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Create Your First Task
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {visibleOverdue.length > 0 && (
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Overdue ({overdueRows.length})
                </div>
                <ul className="space-y-2">{visibleOverdue.map(renderRow)}</ul>
              </div>
            )}

            {visibleToday.length > 0 && (
              <div>
                {visibleOverdue.length > 0 && (
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    Due today ({todayRows.length})
                  </p>
                )}
                <ul className="space-y-2">{visibleToday.map(renderRow)}</ul>
              </div>
            )}

            {allRowsCount > 5 && (
              <p className="text-right text-[11px] text-[var(--text-muted)]">
                Showing 5 of {allRowsCount} items ·{' '}
                <Link to="/tasks" className="font-semibold text-[#6C5CE7] hover:underline">
                  View all tasks
                </Link>
              </p>
            )}
          </>
        )}
      </div>

      {/* Subtle upcoming exam callout strip */}
      {nextExam && (
        <Link
          to="/exams"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#6C5CE7]/8 px-3.5 py-2.5 text-xs transition-colors hover:bg-[#6C5CE7]/12"
        >
          <span className="truncate text-[var(--text-main)]">
            Upcoming exam: <strong className="font-semibold">{nextExam.name}</strong>
            {nextExam.date ? `, ${formatShortDate(nextExam.date)}` : ''}
          </span>
          <span className="shrink-0 font-semibold text-[#6C5CE7]">
            {nextExam.isToday ? 'Today' : `${nextExam.daysRemaining}d left`}
          </span>
        </Link>
      )}
    </Card>
  );
}
