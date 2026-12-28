import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Examination, FocusSession, PersonalTask } from '@/types/productivity';
import type { SharedTask } from '@/types/room';
import { cn } from '@/utils/cn';
import { formatShortDate, toLocalDateKey } from '@/utils/date';

interface MiniCalendarProps {
  exams: Examination[];
  personalTasks: PersonalTask[];
  assignedTasks: SharedTask[];
  focusSessions: FocusSession[];
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MiniCalendar({
  exams,
  personalTasks,
  assignedTasks,
  focusSessions,
}: MiniCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  // Build real indicator sets keyed by local YYYY-MM-DD
  const markers = useMemo(() => {
    const examDays = new Map<string, Examination[]>();
    const taskDays = new Map<string, Array<{ id: string; title: string; isShared: boolean }>>();
    const focusDays = new Map<string, number>();

    for (const exam of exams) {
      const key = toLocalDateKey(exam.date);
      if (!key) continue;
      examDays.set(key, [...(examDays.get(key) ?? []), exam]);
    }
    for (const t of personalTasks) {
      if (!t.dueDate) continue;
      const key = toLocalDateKey(t.dueDate);
      if (!key) continue;
      taskDays.set(key, [...(taskDays.get(key) ?? []), { id: t.id, title: t.title, isShared: false }]);
    }
    for (const t of assignedTasks) {
      if (!t.dueDate) continue;
      const key = toLocalDateKey(t.dueDate);
      if (!key) continue;
      taskDays.set(key, [...(taskDays.get(key) ?? []), { id: t.id, title: t.title, isShared: true }]);
    }
    for (const s of focusSessions) {
      const key = toLocalDateKey(s.endedAt);
      if (!key) continue;
      focusDays.set(key, (focusDays.get(key) ?? 0) + Math.round(s.focusedSeconds / 60));
    }

    return { examDays, taskDays, focusDays };
  }, [exams, personalTasks, assignedTasks, focusSessions]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  // Monday-first grid cells
  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const list: Array<{ key: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i += 1) list.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      list.push({
        key: toLocalDateKey(new Date(viewYear, viewMonth, d)),
        day: d,
      });
    }
    return list;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedExams = markers.examDays.get(selectedKey) ?? [];
  const selectedTasks = markers.taskDays.get(selectedKey) ?? [];
  const selectedFocusMin = markers.focusDays.get(selectedKey) ?? 0;
  const hasSelectedItems = selectedExams.length > 0 || selectedTasks.length > 0 || selectedFocusMin > 0;
  const nextUpcomingExam = exams.find((e) => !e.isPast);

  return (
    <Card className="flex h-full flex-col rounded-[20px] p-5">
      {/* Month header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Previous month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <Link
          to="/calendar"
          className="text-sm font-semibold text-[var(--text-main)] hover:text-[#6C5CE7]"
        >
          {monthLabel}
        </Link>

        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="mt-4 grid grid-cols-7 text-center text-[11px] font-semibold text-[var(--text-muted)]">
        {WEEKDAYS.map((d, i) => (
          <span key={`${d}_${i}`}>{d}</span>
        ))}
      </div>

      {/* Days grid */}
      <div className="mt-2 grid grid-cols-7 gap-y-1 text-center">
        {cells.map((cell, idx) => {
          if (!cell) return <span key={`empty_${idx}`} className="h-9" />;
          const isToday = cell.key === todayKey;
          const isSelected = cell.key === selectedKey;
          const hasExam = markers.examDays.has(cell.key);
          const hasTask = markers.taskDays.has(cell.key);
          const hasFocus = markers.focusDays.has(cell.key);

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => setSelectedKey(cell.key)}
              aria-label={`View activities for ${cell.key}`}
              aria-pressed={isSelected}
              className={cn(
                'mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-colors cursor-pointer',
                isToday
                  ? 'bg-[#6C5CE7] font-semibold text-white'
                  : isSelected
                    ? 'bg-[#6C5CE7]/15 font-semibold text-[#5B4BD6] ring-1 ring-[#6C5CE7]/40'
                    : 'text-[var(--text-main)] hover:bg-[var(--surface-subtle)]',
              )}
            >
              <span>{cell.day}</span>
              {(hasExam || hasTask || hasFocus) && (
                <span className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                  {hasExam && (
                    <span className={cn('h-1 w-1 rounded-full', isToday ? 'bg-white' : 'bg-sky-500')} />
                  )}
                  {hasTask && (
                    <span className={cn('h-1 w-1 rounded-full', isToday ? 'bg-amber-200' : 'bg-amber-500')} />
                  )}
                  {hasFocus && (
                    <span className={cn('h-1 w-1 rounded-full', isToday ? 'bg-emerald-200' : 'bg-emerald-500')} />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border-color)] pt-2.5 text-[10px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" aria-hidden="true" />
          Exams
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
          Tasks
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          Focus
        </span>
      </div>

      {/* Selected date activities */}
      <div className="mt-3 flex-1 space-y-2 rounded-xl bg-[var(--surface-bg)]/65 p-3 text-xs">
        <p className="font-semibold text-[var(--text-main)]">
          {selectedKey === todayKey ? 'Today' : formatShortDate(selectedKey)}
        </p>
        {!hasSelectedItems ? (
          <p className="text-[11px] text-[var(--text-muted)]">No activities logged or due on this date.</p>
        ) : (
          <ul className="space-y-1.5">
            {selectedExams.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate font-medium text-sky-700">
                  Exam: {e.name}
                </span>
                <Badge tone="primary">{e.preparationPercent}%</Badge>
              </li>
            ))}
            {selectedTasks.slice(0, 3).map((t) => (
              <li key={`${t.isShared ? 's' : 'p'}_${t.id}`} className="truncate text-[11px] text-[var(--text-main)]">
                • {t.title}
                {t.isShared ? ' (Shared)' : ''}
              </li>
            ))}
            {selectedFocusMin > 0 && (
              <li className="text-[11px] font-medium text-emerald-700">
                Focus logged: {selectedFocusMin} min
              </li>
            )}
          </ul>
        )}
      </div>

      {/* Compact upcoming exam summary below calendar */}
      {nextUpcomingExam && (
        <Link
          to="/exams"
          className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] px-3 py-2 text-xs hover:border-[#6C5CE7]/35"
        >
          <span className="flex min-w-0 items-center gap-2">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-sky-500" aria-hidden="true" />
            <span className="truncate font-medium text-[var(--text-main)]">
              {nextUpcomingExam.subjectName || nextUpcomingExam.name}
            </span>
          </span>
          <span className="shrink-0 text-[11px] font-semibold text-sky-600">
            {nextUpcomingExam.isToday ? 'Today' : `${nextUpcomingExam.daysRemaining}d`}
          </span>
        </Link>
      )}
    </Card>
  );
}
