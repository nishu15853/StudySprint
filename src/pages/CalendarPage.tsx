import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { productivityService } from '@/services/productivityService';
import { roomService } from '@/services/roomService';
import type { Examination, FocusSession, PersonalTask } from '@/types/productivity';
import type { SharedTask } from '@/types/room';
import { cn } from '@/utils/cn';
import { formatMinutesCompact, formatShortDate, toLocalDateKey } from '@/utils/date';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarPage() {
  const { status } = useAuth();
  const isAuthenticated = status === 'authenticated';
  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const [loading, setLoading] = useState(false);
  const [exams, setExams] = useState<Examination[]>([]);
  const [personalTasks, setPersonalTasks] = useState<PersonalTask[]>([]);
  const [assignedTasks, setAssignedTasks] = useState<SharedTask[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      productivityService.listExams(),
      productivityService.listTasks({ sort: 'deadline' }),
      productivityService.listFocusSessions(),
      roomService.getDashboardSummary(),
    ])
      .then(([e, t, f, r]) => {
        if (cancelled) return;
        setExams(e);
        setPersonalTasks(t);
        setFocusSessions(f);
        setAssignedTasks(r.assignedTasks);
      })
      .catch(() => {
        // Keep calendar usable
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const byDate = useMemo(() => {
    const examMap = new Map<string, Examination[]>();
    const taskMap = new Map<string, Array<{ id: string; title: string; isShared: boolean; completed: boolean }>>();
    const focusMap = new Map<string, number>();

    for (const exam of exams) {
      const k = toLocalDateKey(exam.date);
      if (k) examMap.set(k, [...(examMap.get(k) ?? []), exam]);
    }
    for (const t of personalTasks) {
      if (!t.dueDate) continue;
      const k = toLocalDateKey(t.dueDate);
      if (k) {
        taskMap.set(k, [
          ...(taskMap.get(k) ?? []),
          { id: t.id, title: t.title, isShared: false, completed: t.status === 'completed' },
        ]);
      }
    }
    for (const t of assignedTasks) {
      if (!t.dueDate) continue;
      const k = toLocalDateKey(t.dueDate);
      if (k) {
        taskMap.set(k, [
          ...(taskMap.get(k) ?? []),
          { id: t.id, title: t.title, isShared: true, completed: t.status === 'completed' },
        ]);
      }
    }
    for (const s of focusSessions) {
      const k = toLocalDateKey(s.endedAt);
      if (k) focusMap.set(k, (focusMap.get(k) ?? 0) + Math.round(s.focusedSeconds / 60));
    }

    return { examMap, taskMap, focusMap };
  }, [exams, personalTasks, assignedTasks, focusSessions]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<{ key: string; day: number } | null> = [];
    for (let i = 0; i < offset; i += 1) list.push(null);
    for (let d = 1; d <= total; d += 1) {
      list.push({ key: toLocalDateKey(new Date(viewYear, viewMonth, d)), day: d });
    }
    return list;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectedExams = byDate.examMap.get(selectedKey) ?? [];
  const selectedTasks = byDate.taskMap.get(selectedKey) ?? [];
  const selectedFocusMin = byDate.focusMap.get(selectedKey) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-main)] sm:text-[28px]">Calendar</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            View examinations, task deadlines, and completed focus sessions by local date.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/tasks?new=1">
            <Button variant="outline" size="sm">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Task
            </Button>
          </Link>
          <Link to="/exams?new=1">
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Exam
            </Button>
          </Link>
        </div>
      </div>

      {!isAuthenticated ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            Sign in to sync your examinations, task deadlines, and focus history with the calendar.
          </p>
          <Link to="/login" className="mt-4 inline-flex">
            <Button size="sm">Sign in</Button>
          </Link>
        </Card>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
          Loading schedule…
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Card className="rounded-[20px] p-5 sm:p-6 xl:col-span-8">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[var(--text-main)]">{monthLabel}</h2>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setViewYear(today.getFullYear());
                    setViewMonth(today.getMonth());
                    setSelectedKey(todayKey);
                  }}
                  className="h-8 text-xs"
                >
                  Today
                </Button>
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-7 text-center text-xs font-semibold text-[var(--text-muted)]">
              {WEEKDAYS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
              {cells.map((cell, idx) => {
                if (!cell) return <div key={`e_${idx}`} className="min-h-[60px] sm:min-h-[76px]" />;
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedKey;
                const dayExams = byDate.examMap.get(cell.key) ?? [];
                const dayTasks = byDate.taskMap.get(cell.key) ?? [];
                const dayFocus = byDate.focusMap.get(cell.key) ?? 0;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedKey(cell.key)}
                    className={cn(
                      'flex min-h-[60px] flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors cursor-pointer sm:min-h-[76px]',
                      isSelected
                        ? 'border-[#6C5CE7] bg-[#6C5CE7]/8'
                        : 'border-[var(--border-color)] bg-[var(--surface-bg)]/40 hover:bg-[var(--surface-subtle)]',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-semibold tabular-nums',
                        isToday ? 'bg-[#6C5CE7] text-white' : 'text-[var(--text-main)]',
                      )}
                    >
                      {cell.day}
                    </span>

                    <div className="flex flex-wrap gap-1">
                      {dayExams.length > 0 && (
                        <span className="rounded bg-sky-500/15 px-1 text-[10px] font-semibold text-sky-700">
                          {dayExams.length}E
                        </span>
                      )}
                      {dayTasks.length > 0 && (
                        <span className="rounded bg-amber-500/15 px-1 text-[10px] font-semibold text-amber-700">
                          {dayTasks.length}T
                        </span>
                      )}
                      {dayFocus > 0 && (
                        <span className="rounded bg-emerald-500/15 px-1 text-[10px] font-semibold text-emerald-700">
                          {dayFocus}m
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Selected Date Detail Panel */}
          <Card className="h-fit space-y-4 rounded-[20px] p-5 sm:p-6 xl:col-span-4">
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              {selectedKey === todayKey ? 'Today' : formatShortDate(selectedKey)}
              <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">{selectedKey}</span>
            </h2>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-600">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Examinations ({selectedExams.length})
              </div>
              {selectedExams.length === 0 ? (
                <p className="mt-1 text-xs text-[var(--text-muted)]">None scheduled.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {selectedExams.map((exam) => (
                    <li
                      key={exam.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-bg)] px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[var(--text-main)]">{exam.name}</span>
                      <Badge tone="primary">{exam.preparationPercent}% ready</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Tasks ({selectedTasks.length})
              </div>
              {selectedTasks.length === 0 ? (
                <p className="mt-1 text-xs text-[var(--text-muted)]">No tasks due.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {selectedTasks.map((t) => (
                    <li
                      key={`${t.isShared ? 's' : 'p'}_${t.id}`}
                      className="rounded-lg bg-[var(--surface-bg)] px-3 py-2 text-xs"
                    >
                      <span
                        className={cn(
                          'font-medium',
                          t.completed
                            ? 'text-[var(--text-muted)] line-through'
                            : 'text-[var(--text-main)]',
                        )}
                      >
                        {t.title}
                      </span>
                      {t.isShared && (
                        <Badge tone="neutral" className="ml-2">
                          Shared
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                Focus Time
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-main)]">
                {selectedFocusMin > 0 ? formatMinutesCompact(selectedFocusMin) : 'No sessions logged'}
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
