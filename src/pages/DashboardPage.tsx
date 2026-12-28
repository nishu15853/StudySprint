import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CalendarClock,
  CheckSquare,
  FileText,
  Play,
  Timer,
  Users,
} from 'lucide-react';
import { ContinueLearningSection } from '@/components/dashboard/ContinueLearningSection';
import { MiniCalendar } from '@/components/dashboard/MiniCalendar';
import {
  NeedsRevisionSection,
  type RevisionTopicRef,
} from '@/components/dashboard/NeedsRevisionSection';
import { OnboardingCard } from '@/components/dashboard/OnboardingCard';
import { TodaysStudyPlan } from '@/components/dashboard/TodaysStudyPlan';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { useStudy } from '@/hooks/useStudy';
import { useSubjects } from '@/hooks/useSubjects';
import { useToast } from '@/hooks/useToast';
import { productivityService } from '@/services/productivityService';
import { roomService } from '@/services/roomService';
import type {
  Examination,
  FocusSession,
  PersonalNote,
  PersonalTask,
} from '@/types/productivity';
import type { CollaborativeDashboard, SharedTask } from '@/types/room';
import {
  formatDisplayDate,
  formatMinutesCompact,
  formatRelativeTime,
  formatShortDate,
  getGreeting,
  toLocalDateKey,
} from '@/utils/date';

const DashboardAnalyticsRow = lazy(() =>
  import('@/components/dashboard/DashboardAnalyticsRow').then((m) => ({
    default: m.DashboardAnalyticsRow,
  })),
);

export function DashboardPage() {
  const { user, status } = useAuth();
  const { state } = useStudy();
  const { subjects, updateTopic } = useSubjects();
  const { showToast } = useToast();

  const isAuthenticated = status === 'authenticated' && user !== null;
  const greetingName = isAuthenticated ? user.name.trim().split(/\s+/)[0] : state.profileName;

  const [personalTasks, setPersonalTasks] = useState<PersonalTask[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [collab, setCollab] = useState<CollaborativeDashboard | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setPersonalTasks([]);
      setExams([]);
      setNotes([]);
      setFocusSessions([]);
      setCollab(null);
      setDashboardLoading(false);
      return;
    }

    setDashboardLoading(true);
    try {
      const [taskList, examList, noteList, sessionList, roomSummary] = await Promise.all([
        productivityService.listTasks({ sort: 'deadline' }),
        productivityService.listExams(),
        productivityService.listNotes(),
        productivityService.listFocusSessions(),
        roomService.getDashboardSummary(),
      ]);
      setPersonalTasks(taskList);
      setExams(examList);
      setNotes(noteList);
      setFocusSessions(sessionList);
      setCollab(roomSummary);
    } catch {
      // Keep dashboard usable if one endpoint fails
    } finally {
      setDashboardLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // Real syllabus counts & status distribution
  const syllabusStats = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let needsRevision = 0;
    let notStarted = 0;

    for (const subject of subjects) {
      for (const unit of subject.units) {
        for (const topic of unit.topics) {
          if (topic.status === 'completed') completed += 1;
          else if (topic.status === 'in_progress') inProgress += 1;
          else if (topic.status === 'needs_revision') needsRevision += 1;
          else notStarted += 1;
        }
      }
    }

    const total = completed + inProgress + needsRevision + notStarted;
    const overallPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, inProgress, needsRevision, notStarted, total, overallPercent };
  }, [subjects]);

  const upcomingExams = useMemo(
    () =>
      exams
        .filter((e) => !e.isPast)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [exams],
  );
  const nextExam = upcomingExams[0];

  const assignedTasks = collab?.assignedTasks ?? [];
  const pendingPersonalCount = personalTasks.filter((t) => t.status !== 'completed').length;
  const pendingSharedCount = assignedTasks.filter((t) => t.status !== 'completed').length;
  const totalUniquePending = pendingPersonalCount + pendingSharedCount;
  const overdueCount =
    personalTasks.filter((t) => t.status !== 'completed' && t.isOverdue).length +
    assignedTasks.filter((t) => t.status !== 'completed' && t.isOverdue).length;

  const todayKey = toLocalDateKey(new Date());
  const todaySessions = focusSessions.filter((s) => toLocalDateKey(s.endedAt) === todayKey);
  const todayFocusMinutes = Math.round(
    todaySessions.reduce((sum, s) => sum + s.focusedSeconds, 0) / 60,
  );

  // Concise real summary line under greeting
  const summaryLine = useMemo(() => {
    if (syllabusStats.total > 0) {
      return `You have completed ${syllabusStats.completed} of ${syllabusStats.total} topics this semester.`;
    }
    if (nextExam) {
      return nextExam.isToday
        ? `Your examination ${nextExam.name} is scheduled for today.`
        : `Your next examination is in ${nextExam.daysRemaining} day${nextExam.daysRemaining === 1 ? '' : 's'}.`;
    }
    if (totalUniquePending > 0) {
      return `You have ${totalUniquePending} pending task${totalUniquePending === 1 ? '' : 's'} to tackle.`;
    }
    return formatDisplayDate();
  }, [syllabusStats.total, syllabusStats.completed, nextExam, totalUniquePending]);

  const handleTogglePersonalTask = async (task: PersonalTask) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      const updated = await productivityService.updateTask(task.id, { status: nextStatus });
      setPersonalTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast(nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update task.', 'error');
    }
  };

  const handleToggleSharedTask = async (task: SharedTask) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      const updated = await roomService.updateTask(task.roomId, task.id, { status: nextStatus });
      setCollab((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          assignedTasks: prev.assignedTasks.map((t) =>
            t.id === updated.id ? { ...t, ...updated } : t,
          ),
        };
      });
      showToast(
        nextStatus === 'completed' ? 'Shared task completed.' : 'Shared task reopened.',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update shared task.', 'error');
    }
  };

  const handleCompleteRevisionTopic = async (item: RevisionTopicRef) => {
    try {
      await updateTopic(item.subjectId, item.unitId, item.topicId, { status: 'completed' });
      showToast(`Marked “${item.topicTitle}” as completed.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update topic.', 'error');
    }
  };

  const showRecentRow =
    isAuthenticated &&
    (notes.length > 0 || (collab?.rooms.length ?? 0) > 0 || (collab?.recentActivity.length ?? 0) > 0);

  return (
    <div className="space-y-6">
      {/* 1. Compact Personalized Greeting */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[var(--font-display)] text-[28px] font-bold leading-tight text-[var(--text-main)] sm:text-[30px]">
            {getGreeting()}, {greetingName}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {formatDisplayDate()}
            {syllabusStats.total > 0 || nextExam || totalUniquePending > 0
              ? ` · ${summaryLine}`
              : ''}
          </p>
        </div>

        <Link to="/focus" className="w-fit shrink-0">
          <Button variant="outline" size="md" className="border-[#6C5CE7]/40 text-[#5B4BD6] hover:bg-[#6C5CE7]/8">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Start Focus
          </Button>
        </Link>
      </div>

      {/* 2. Compact Collapsible Onboarding Banner */}
      {isAuthenticated && user && (
        <OnboardingCard
          userId={user.id}
          steps={[
            {
              id: 'profile',
              label: 'Complete profile',
              description: 'Add university, course, or semester',
              to: '/profile',
              completed: Boolean(user.university || user.course || user.semester),
            },
            {
              id: 'subject',
              label: 'Add first subject',
              description: 'Create a course for this semester',
              to: '/subjects?new=1',
              completed: subjects.length > 0,
            },
            {
              id: 'syllabus',
              label: 'Import a syllabus',
              description: 'Extract units & topics from PDF or text',
              to: '/subjects/import',
              completed: syllabusStats.total > 0,
            },
            {
              id: 'task',
              label: 'Create first task',
              description: 'Plan an assignment or study block',
              to: '/tasks?new=1',
              completed: personalTasks.length > 0,
            },
            {
              id: 'room',
              label: 'Join or create a room',
              description: 'Collaborate with classmates',
              to: '/rooms',
              completed: Boolean(collab && collab.rooms.length > 0),
            },
          ]}
        />
      )}

      {/* 3. Four Balanced Overview Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardLoading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <Card key={idx} className="rounded-[20px] p-5">
              <div className="flex items-center gap-3.5">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-6 w-14" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </Card>
          ))
        ) : (
          <>
            {/* Card 1: Syllabus Progress (Purple) */}
            <Link to="/subjects" className="group block rounded-[20px]">
              <Card className="flex h-full items-center gap-4 rounded-[20px] p-5 transition-all group-hover:border-[#6C5CE7]/40">
                <ProgressRing
                  value={syllabusStats.overallPercent}
                  size={56}
                  strokeWidth={6}
                  color="#6C5CE7"
                  label={`Syllabus progress ${syllabusStats.overallPercent}%`}
                  textClassName="absolute text-xs font-bold tabular-nums text-[var(--text-main)]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-muted)]">Syllabus Progress</p>
                  <p className="mt-0.5 font-[var(--font-display)] text-2xl font-bold tabular-nums text-[var(--text-main)]">
                    {syllabusStats.overallPercent}%
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {syllabusStats.completed} of {syllabusStats.total} topics
                  </p>
                </div>
              </Card>
            </Link>

            {/* Card 2: Pending Tasks (Orange/Amber) */}
            <Link to="/tasks" className="group block rounded-[20px]">
              <Card className="flex h-full items-center gap-4 rounded-[20px] p-5 transition-all group-hover:border-amber-500/40">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-600">
                  <CheckSquare className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-muted)]">Pending Tasks</p>
                  <p className="mt-0.5 font-[var(--font-display)] text-2xl font-bold tabular-nums text-[var(--text-main)]">
                    {isAuthenticated ? totalUniquePending : '—'}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {isAuthenticated
                      ? `${overdueCount > 0 ? `${overdueCount} overdue · ` : ''}${pendingSharedCount} shared`
                      : 'Sign in for synced tasks'}
                  </p>
                </div>
              </Card>
            </Link>

            {/* Card 3: Next Examination (Blue) */}
            <Link to="/exams" className="group block rounded-[20px]">
              <Card className="flex h-full items-center gap-4 rounded-[20px] p-5 transition-all group-hover:border-sky-500/40">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-600">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-muted)]">Next Examination</p>
                  <p className="mt-0.5 font-[var(--font-display)] text-2xl font-bold tabular-nums text-[var(--text-main)]">
                    {nextExam
                      ? nextExam.isToday
                        ? 'Today'
                        : `${nextExam.daysRemaining}d`
                      : '—'}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {nextExam
                      ? `${nextExam.subjectName || nextExam.name} · ${formatShortDate(nextExam.date)}`
                      : 'No upcoming exams'}
                  </p>
                </div>
              </Card>
            </Link>

            {/* Card 4: Today's Focus (Green) */}
            <Link to="/focus" className="group block rounded-[20px]">
              <Card className="flex h-full items-center gap-4 rounded-[20px] p-5 transition-all group-hover:border-emerald-500/40">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600">
                  <Timer className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-muted)]">Today’s Focus</p>
                  <p className="mt-0.5 font-[var(--font-display)] text-2xl font-bold tabular-nums text-[var(--text-main)]">
                    {isAuthenticated ? formatMinutesCompact(todayFocusMinutes) : '—'}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {isAuthenticated
                      ? `${todaySessions.length} session${todaySessions.length === 1 ? '' : 's'} · Start focus`
                      : 'Sign in to log sessions'}
                  </p>
                </div>
              </Card>
            </Link>
          </>
        )}
      </div>

      {/* 4. Today's Study Plan (~65%) & Interactive Mini Calendar (~35%) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:gap-6">
        <div className="xl:col-span-8">
          <TodaysStudyPlan
            personalTasks={personalTasks}
            assignedTasks={assignedTasks}
            nextExam={nextExam}
            isAuthenticated={isAuthenticated}
            onTogglePersonalTask={handleTogglePersonalTask}
            onToggleSharedTask={handleToggleSharedTask}
          />
        </div>
        <div className="xl:col-span-4">
          <MiniCalendar
            exams={exams}
            personalTasks={personalTasks}
            assignedTasks={assignedTasks}
            focusSessions={focusSessions}
          />
        </div>
      </div>

      {/* 5. Continue Learning (3-column subject cards) */}
      <ContinueLearningSection subjects={subjects} />

      {/* 6. Compact Needs Revision Section */}
      <NeedsRevisionSection
        subjects={subjects}
        localTopicCount={state.revisionTopics.length}
        onMarkCompleted={handleCompleteRevisionTopic}
      />

      {/* 7. Weekly Study Activity & Syllabus Distribution (lazy-loaded Recharts) */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
            <Card className="h-64 rounded-[20px] p-6">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="mt-6 h-40 w-full rounded-xl" />
            </Card>
            <Card className="h-64 rounded-[20px] p-6">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="mt-6 h-40 w-full rounded-xl" />
            </Card>
          </div>
        }
      >
        <DashboardAnalyticsRow
          focusSessions={focusSessions}
          distribution={{
            completed: syllabusStats.completed,
            inProgress: syllabusStats.inProgress,
            needsRevision: syllabusStats.needsRevision,
            notStarted: syllabusStats.notStarted,
            total: syllabusStats.total,
          }}
        />
      </Suspense>

      {/* 8. Compact Recent Workspace Row */}
      {showRecentRow && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
          {/* Recent Notes */}
          <Card className="rounded-[20px] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-main)]">Recent Notes</h2>
              </div>
              <Link to="/notes" className="text-xs font-medium text-[#6C5CE7] hover:underline">
                View all
              </Link>
            </div>
            {notes.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                No notes yet.{' '}
                <Link to="/notes?new=1" className="font-medium text-[#6C5CE7] hover:underline">
                  Create one
                </Link>
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {notes.slice(0, 3).map((note) => (
                  <li key={note.id}>
                    <Link
                      to="/notes"
                      className="block rounded-xl bg-[var(--surface-bg)]/70 px-3 py-2 text-xs transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <p className="truncate font-medium text-[var(--text-main)]">{note.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {note.subjectName ? `${note.subjectName} · ` : ''}
                        {formatRelativeTime(note.updatedAt)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* My Study Rooms */}
          <Card className="rounded-[20px] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-main)]">My Study Rooms</h2>
              </div>
              <Link to="/rooms" className="text-xs font-medium text-[#6C5CE7] hover:underline">
                View all
              </Link>
            </div>
            {!collab || collab.rooms.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                Not in any study rooms yet.{' '}
                <Link to="/rooms" className="font-medium text-[#6C5CE7] hover:underline">
                  Explore rooms
                </Link>
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {collab.rooms.slice(0, 3).map((room) => (
                  <li key={room.id}>
                    <Link
                      to={`/rooms/${room.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-bg)]/70 px-3 py-2 text-xs transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <span className="truncate font-medium text-[var(--text-main)]">
                        {room.name}
                      </span>
                      <Badge tone="neutral">{room.pendingTasks} pending</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Recent Activity */}
          <Card className="rounded-[20px] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[var(--text-main)]">Recent Activity</h2>
              </div>
              <Link to="/rooms" className="text-xs font-medium text-[#6C5CE7] hover:underline">
                View all
              </Link>
            </div>
            {!collab || collab.recentActivity.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                Activity from your study rooms will appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {collab.recentActivity.slice(0, 3).map((item) => (
                  <li key={item.id} className="text-xs">
                    <p className="line-clamp-2 text-[var(--text-main)]">
                      <strong className="font-semibold">{item.actorName}</strong> {item.message}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                      {item.roomName} · {formatRelativeTime(item.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
