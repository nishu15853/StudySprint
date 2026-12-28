import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useSubjects } from '@/hooks/useSubjects';
import { productivityService } from '@/services/productivityService';
import type { FocusSession, PersonalTask } from '@/types/productivity';
import { cn } from '@/utils/cn';
import { formatRelativeTime } from '@/utils/date';

type TimerMode = 'focus' | 'short_break' | 'long_break';

interface ActiveTimerState {
  clientSessionId: string;
  mode: TimerMode;
  status: 'idle' | 'running' | 'paused';
  plannedSeconds: number;
  remainingMs: number;
  targetEndMs: number | null;
  startedAtIso: string | null;
  lastResumeMs: number | null;
  accumulatedFocusedMs: number;
  subjectId: string;
  taskId: string;
}

const ACTIVE_KEY_BASE = 'studyos.activeFocus.v1';

function getActiveTimerKey(userId: string | null): string {
  return userId ? `${ACTIVE_KEY_BASE}.user_${userId}` : `${ACTIVE_KEY_BASE}.guest`;
}

const DEFAULT_MINUTES: Record<TimerMode, number> = {
  focus: 25,
  short_break: 5,
  long_break: 15,
};

function makeSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `focus_${crypto.randomUUID()}`;
  }
  return `focus_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultTimer(): ActiveTimerState {
  const secs = DEFAULT_MINUTES.focus * 60;
  return {
    clientSessionId: makeSessionId(),
    mode: 'focus',
    status: 'idle',
    plannedSeconds: secs,
    remainingMs: secs * 1000,
    targetEndMs: null,
    startedAtIso: null,
    lastResumeMs: null,
    accumulatedFocusedMs: 0,
    subjectId: '',
    taskId: '',
  };
}

function readStoredTimer(key: string): ActiveTimerState | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveTimerState;
    if (typeof parsed.remainingMs !== 'number' || typeof parsed.plannedSeconds !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredTimer(key: string, state: ActiveTimerState | null): void {
  try {
    if (!state) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusPage() {
  const { user, status: authStatus } = useAuth();
  const { subjects } = useSubjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = authStatus === 'authenticated' && user !== null;
  const activeKey = getActiveTimerKey(isAuthenticated ? user.id : null);

  const [timer, setTimer] = useState<ActiveTimerState>(
    () => readStoredTimer(activeKey) ?? createDefaultTimer(),
  );
  const activeKeyRef = useRef(activeKey);
  const skipPersistRef = useRef(false);

  // Reload timer when switching accounts or entering/exiting Guest Mode
  useEffect(() => {
    if (activeKeyRef.current === activeKey) return;
    activeKeyRef.current = activeKey;
    skipPersistRef.current = true;
    const restored = readStoredTimer(activeKey) ?? createDefaultTimer();
    setTimer(restored);
    setDisplayRemainingMs(restored.remainingMs);
  }, [activeKey]);

  const [customMinutes, setCustomMinutes] = useState('25');
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [suggestLongBreak, setSuggestLongBreak] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [displayRemainingMs, setDisplayRemainingMs] = useState(timer.remainingMs);
  const finishingRef = useRef<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [sessionList, taskList] = await Promise.all([
        productivityService.listFocusSessions(),
        productivityService.listTasks({ status: 'todo' }),
      ]);
      setSessions(sessionList);
      setTasks(taskList);
      setCompletedCount(sessionList.length);
    } catch {
      // Quietly ignore if offline
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  // Preselect subject when launched from Today's Study Plan or Needs Revision
  useEffect(() => {
    const paramSubjectId = searchParams.get('subjectId');
    if (paramSubjectId) {
      setTimer((prev) =>
        prev.status === 'idle' ? { ...prev, subjectId: paramSubjectId } : prev,
      );
      const next = new URLSearchParams(searchParams);
      next.delete('subjectId');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Persist active timer state strictly under the active user/guest key
  useEffect(() => {
    if (skipPersistRef.current) {
      skipPersistRef.current = false;
      return;
    }
    writeStoredTimer(activeKeyRef.current, timer);
  }, [timer]);

  const finishSession = useCallback(
    async (snapshot: ActiveTimerState) => {
      if (finishingRef.current === snapshot.clientSessionId) return;
      finishingRef.current = snapshot.clientSessionId;

      const nowMs = Date.now();
      const finalFocusedMs =
        snapshot.mode === 'focus'
          ? snapshot.accumulatedFocusedMs +
            (snapshot.lastResumeMs ? Math.max(0, nowMs - snapshot.lastResumeMs) : 0)
          : 0;
      const focusedSeconds = Math.max(
        1,
        Math.min(snapshot.plannedSeconds, Math.round(finalFocusedMs / 1000)),
      );

      if (snapshot.mode === 'focus') {
        const nextCount = completedCount + 1;
        setCompletedCount(nextCount);
        const shouldLong = nextCount > 0 && nextCount % 4 === 0;
        setSuggestLongBreak(shouldLong);
        setNotice(
          shouldLong
            ? 'Focus session completed! You have completed 4 sessions — consider taking a 15-minute long break.'
            : 'Focus session completed and logged.',
        );

        if (isAuthenticated && snapshot.startedAtIso) {
          try {
            await productivityService.recordFocusSession({
              clientSessionId: snapshot.clientSessionId,
              subjectId: snapshot.subjectId || null,
              taskId: snapshot.taskId || null,
              startedAt: snapshot.startedAtIso,
              endedAt: new Date(nowMs).toISOString(),
              focusedSeconds,
              plannedSeconds: snapshot.plannedSeconds,
            });
            await loadHistory();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save focus session.');
          }
        }
      } else {
        setNotice('Break finished! Ready for your next focus session.');
      }

      // Preserve custom planned duration instead of silently resetting to default
      const nextSecs = snapshot.plannedSeconds;
      setTimer({
        ...snapshot,
        clientSessionId: makeSessionId(),
        status: 'idle',
        plannedSeconds: nextSecs,
        remainingMs: nextSecs * 1000,
        targetEndMs: null,
        startedAtIso: null,
        lastResumeMs: null,
        accumulatedFocusedMs: 0,
      });
      setDisplayRemainingMs(nextSecs * 1000);
    },
    [completedCount, isAuthenticated, loadHistory],
  );

  // Timestamp-driven tick loop (accurate across tab switches & reloads)
  useEffect(() => {
    if (timer.status !== 'running' || !timer.targetEndMs) {
      setDisplayRemainingMs(timer.remainingMs);
      return;
    }

    const tick = () => {
      const left = Math.max(0, timer.targetEndMs! - Date.now());
      setDisplayRemainingMs(left);
      if (left <= 0) {
        void finishSession(timer);
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [timer, finishSession]);

  const switchMode = (nextMode: TimerMode, minutesOverride?: number) => {
    const mins = minutesOverride ?? DEFAULT_MINUTES[nextMode];
    const secs = Math.max(1, Math.min(180, mins)) * 60;
    setSuggestLongBreak(false);
    setNotice(null);
    setTimer((prev) => ({
      ...prev,
      clientSessionId: makeSessionId(),
      mode: nextMode,
      status: 'idle',
      plannedSeconds: secs,
      remainingMs: secs * 1000,
      targetEndMs: null,
      startedAtIso: null,
      lastResumeMs: null,
      accumulatedFocusedMs: 0,
    }));
    setDisplayRemainingMs(secs * 1000);
  };

  const handleStartOrResume = () => {
    const now = Date.now();
    setNotice(null);
    setError(null);
    setTimer((prev) => ({
      ...prev,
      status: 'running',
      targetEndMs: now + prev.remainingMs,
      startedAtIso: prev.startedAtIso ?? new Date(now).toISOString(),
      lastResumeMs: now,
    }));
  };

  const handlePause = () => {
    const now = Date.now();
    setTimer((prev) => {
      if (prev.status !== 'running' || !prev.targetEndMs) return prev;
      const elapsedThisRun = prev.lastResumeMs ? Math.max(0, now - prev.lastResumeMs) : 0;
      const remainingMs = Math.max(0, prev.targetEndMs - now);
      return {
        ...prev,
        status: 'paused',
        remainingMs,
        targetEndMs: null,
        lastResumeMs: null,
        accumulatedFocusedMs:
          prev.mode === 'focus'
            ? prev.accumulatedFocusedMs + elapsedThisRun
            : prev.accumulatedFocusedMs,
      };
    });
  };

  const handleReset = () => {
    setNotice(null);
    setTimer((prev) => ({
      ...prev,
      clientSessionId: makeSessionId(),
      status: 'idle',
      remainingMs: prev.plannedSeconds * 1000,
      targetEndMs: null,
      startedAtIso: null,
      lastResumeMs: null,
      accumulatedFocusedMs: 0,
    }));
    setDisplayRemainingMs(timer.plannedSeconds * 1000);
  };

  // Skipped sessions NEVER record as completed
  const handleSkip = () => {
    const nextMode: TimerMode = timer.mode === 'focus' ? 'short_break' : 'focus';
    switchMode(nextMode);
    setNotice('Session skipped (not counted as completed).');
  };

  const progress =
    timer.plannedSeconds > 0
      ? Math.max(
          0,
          Math.min(100, ((timer.plannedSeconds * 1000 - displayRemainingMs) / (timer.plannedSeconds * 1000)) * 100),
        )
      : 0;

  const radius = 98;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (progress / 100) * circumference;

  const todayMinutes = Math.round(
    sessions
      .filter((s) => new Date(s.endedAt).toDateString() === new Date().toDateString())
      .reduce((sum, s) => sum + s.focusedSeconds, 0) / 60,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-main)]">Focus Timer</h1>
            <Badge tone={isAuthenticated ? 'success' : 'warning'}>
              {isAuthenticated ? 'Sessions saved to MongoDB' : 'Guest Mode · Not persisted remotely'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Timestamp-based Pomodoro timer — accurate across tab switches and page refreshes. Paused
            time, breaks, and skipped sessions are never counted as focus time.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <Badge tone="primary">Sessions: {completedCount}</Badge>
          <Badge tone="neutral">Today: {todayMinutes} min</Badge>
        </div>
      </div>

      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
          {suggestLongBreak && (
            <Button size="sm" variant="outline" className="ml-auto" onClick={() => switchMode('long_break')}>
              Start Long Break (15m)
            </Button>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="flex flex-col items-center p-6 sm:p-8 lg:col-span-7">
          {/* Mode selector */}
          <div className="inline-flex rounded-xl bg-[var(--surface-subtle)] p-1">
            {(
              [
                { id: 'focus', label: 'Focus (25m)' },
                { id: 'short_break', label: 'Short Break (5m)' },
                { id: 'long_break', label: 'Long Break (15m)' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => switchMode(m.id)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer',
                  timer.mode === m.id
                    ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Circular countdown */}
          <div className="relative my-8 flex h-56 w-56 items-center justify-center">
            <svg width="224" height="224" className="-rotate-90" aria-hidden="true">
              <circle
                cx="112"
                cy="112"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-[var(--surface-subtle)]"
              />
              <circle
                cx="112"
                cy="112"
                r={radius}
                fill="none"
                stroke={timer.mode === 'focus' ? '#6C5CE7' : '#10B981'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-200"
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-mono text-5xl font-bold tabular-nums text-[var(--text-main)]">
                {formatClock(displayRemainingMs / 1000)}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                {timer.status === 'running'
                  ? timer.mode === 'focus'
                    ? 'Focusing'
                    : 'Break'
                  : timer.status === 'paused'
                    ? 'Paused'
                    : 'Ready'}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {timer.status === 'running' ? (
              <Button size="lg" onClick={handlePause}>
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause
              </Button>
            ) : (
              <Button size="lg" onClick={handleStartOrResume}>
                <Play className="h-4 w-4" aria-hidden="true" />
                {timer.status === 'paused' ? 'Resume' : 'Start'}
              </Button>
            )}
            <Button size="lg" variant="outline" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </Button>
            <Button size="lg" variant="ghost" onClick={handleSkip}>
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Skip
            </Button>
          </div>
        </Card>

        {/* Session settings & history */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="p-5">
            <h2 className="text-base font-semibold text-[var(--text-main)]">Session settings</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="focus-custom-min" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Custom duration (minutes)
                </label>
                <div className="flex gap-2">
                  <input
                    id="focus-custom-min"
                    type="number"
                    min={1}
                    max={180}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    className="h-9 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => switchMode(timer.mode, Number(customMinutes) || 25)}
                  >
                    Apply
                  </Button>
                </div>
              </div>

              <div>
                <label htmlFor="focus-subj" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Subject (optional)
                </label>
                <select
                  id="focus-subj"
                  value={timer.subjectId}
                  onChange={(e) => setTimer((prev) => ({ ...prev, subjectId: e.target.value }))}
                  className="h-9 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)]"
                >
                  <option value="">No linked subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="focus-task" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Personal task (optional)
                </label>
                <select
                  id="focus-task"
                  value={timer.taskId}
                  onChange={(e) => setTimer((prev) => ({ ...prev, taskId: e.target.value }))}
                  className="h-9 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)]"
                >
                  <option value="">No linked task</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--text-main)]">Recent sessions</h2>
            </div>
            {sessions.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Completed focus sessions will appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {sessions.slice(0, 6).map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)]/60 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--text-main)]">
                        {s.subjectName || s.taskTitle || 'Focus session'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {formatRelativeTime(s.endedAt)}
                      </p>
                    </div>
                    <Badge tone="success">{Math.max(1, Math.round(s.focusedSeconds / 60))} min</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
