import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileUp, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useSubjects } from '@/hooks/useSubjects';
import { productivityService } from '@/services/productivityService';
import type { AnalyticsSummary } from '@/types/productivity';

export function AnalyticsPage() {
  const { status } = useAuth();
  const { subjects } = useSubjects();
  const isAuthenticated = status === 'authenticated';

  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setSummary(null);
      return;
    }
    setLoading(true);
    productivityService
      .getAnalyticsSummary()
      .then(setSummary)
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const tickColor = '#64748b';
  const gridColor = '#e2e8f0';
  const tooltipBg = '#ffffff';
  const tooltipBorder = '#e2e8f0';

  // Build fallback syllabus snapshot for Guest Mode (never fabricated!)
  const guestTotals = subjects.reduce(
    (acc, subject) => {
      for (const unit of subject.units) {
        for (const topic of unit.topics) {
          if (topic.status === 'completed') acc.completed += 1;
          else if (topic.status === 'in_progress') acc.inProgress += 1;
          else if (topic.status === 'needs_revision') acc.needsRevision += 1;
          else acc.notStarted += 1;
        }
      }
      return acc;
    },
    { completed: 0, inProgress: 0, needsRevision: 0, notStarted: 0 },
  );

  const syllabusStats = summary?.syllabus ?? {
    totalSubjects: subjects.length,
    totalTopics:
      guestTotals.completed +
      guestTotals.inProgress +
      guestTotals.needsRevision +
      guestTotals.notStarted,
    completedTopics: guestTotals.completed,
    inProgressTopics: guestTotals.inProgress,
    needsRevisionTopics: guestTotals.needsRevision,
    notStartedTopics: guestTotals.notStarted,
    overallPercent: 0,
    bySubject: subjects.map((s) => {
      let c = 0;
      let p = 0;
      let r = 0;
      let n = 0;
      for (const u of s.units) {
        for (const t of u.topics) {
          if (t.status === 'completed') c += 1;
          else if (t.status === 'in_progress') p += 1;
          else if (t.status === 'needs_revision') r += 1;
          else n += 1;
        }
      }
      return {
        id: s.id,
        name: s.name,
        code: s.code,
        color: s.color,
        completed: c,
        inProgress: p,
        needsRevision: r,
        notStarted: n,
        total: c + p + r + n,
        progressPercent: s.progressPercent,
      };
    }),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--text-muted)]">
        <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
        Loading analytics…
      </div>
    );
  }

  const pieData = [
    { name: 'Completed', value: syllabusStats.completedTopics, color: '#10B981' },
    { name: 'In Progress', value: syllabusStats.inProgressTopics, color: '#6C5CE7' },
    { name: 'Needs Revision', value: syllabusStats.needsRevisionTopics, color: '#F59E0B' },
    {
      name: 'Not Started',
      value: syllabusStats.notStartedTopics,
      color: '#cbd5e1',
    },
  ].filter((item) => item.value > 0);

  const subjectBarData = syllabusStats.bySubject.map((s) => ({
    name: s.code || (s.name.length > 14 ? `${s.name.slice(0, 12)}…` : s.name),
    completed: s.completed,
    inProgress: s.inProgress,
    needsRevision: s.needsRevision,
    notStarted: s.notStarted,
  }));

  const overallPercent =
    syllabusStats.totalTopics > 0
      ? Math.round((syllabusStats.completedTopics / syllabusStats.totalTopics) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-[var(--text-main)]">Analytics</h1>
          <Badge tone={isAuthenticated ? 'success' : 'warning'}>
            {isAuthenticated ? 'Live MongoDB data' : 'Guest Mode · Syllabus only'}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Every chart below reflects real stored records only — no sample or fabricated data.
        </p>
      </div>

      {/* Top metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Overall syllabus</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
            {overallPercent}%
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {syllabusStats.completedTopics}/{syllabusStats.totalTopics} topics
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Task completion</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
            {summary ? `${summary.tasks.completionPercent}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {summary ? `${summary.tasks.completed}/${summary.tasks.total} tasks` : 'Sign in to track'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Today’s focus</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
            {summary ? `${Math.round(summary.focus.todaySeconds / 60)}m` : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {summary ? `${Math.round(summary.focus.weekSeconds / 60)}m this week` : 'Sign in to track'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Upcoming exams</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-main)]">
            {summary ? summary.exams.length : '—'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {summary && summary.exams[0]
              ? `Next in ${summary.exams[0].daysRemaining}d`
              : 'No exams scheduled'}
          </p>
        </Card>
      </div>

      {syllabusStats.totalTopics === 0 && (!summary || (summary.focus.totalSessions === 0 && summary.tasks.total === 0)) ? (
        <Card className="p-8 text-center sm:p-12">
          <h2 className="text-lg font-semibold text-[var(--text-main)]">No data to visualize yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-muted)]">
            Import a syllabus, create tasks, or complete a focus session to populate your live charts.
          </p>
          <Link to="/subjects/import" className="mt-5 inline-flex">
            <Button>
              <FileUp className="h-4 w-4" aria-hidden="true" />
              Import Syllabus
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Syllabus Pie */}
          <Card className="p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              Completed vs pending topics
            </h2>
            {syllabusStats.totalTopics === 0 ? (
              <p className="py-16 text-center text-sm text-[var(--text-muted)]">
                No syllabus topics added yet.
              </p>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Subject-wise stacked bar */}
          <Card className="p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              Subject-wise completion
            </h2>
            {subjectBarData.length === 0 ? (
              <p className="py-16 text-center text-sm text-[var(--text-muted)]">
                Add subjects to see progress comparisons.
              </p>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectBarData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="completed" name="Completed" stackId="a" fill="#10B981" />
                    <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#6C5CE7" />
                    <Bar dataKey="needsRevision" name="Needs Revision" stackId="a" fill="#F59E0B" />
                    <Bar dataKey="notStarted" name="Not Started" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Daily focus time (last 7 days) */}
          {summary && (
            <Card className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-[var(--text-main)]">
                Weekly focus time (minutes)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {summary.focus.totalSessions} completed session{summary.focus.totalSessions === 1 ? '' : 's'} total
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.focus.daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="minutes" name="Minutes" fill="#6C5CE7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Exam preparation progress */}
          {summary && (
            <Card className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-[var(--text-main)]">
                Examination preparation
              </h2>
              {summary.exams.length === 0 ? (
                <p className="py-16 text-center text-sm text-[var(--text-muted)]">
                  No upcoming examinations scheduled.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {summary.exams.map((exam) => (
                    <li key={exam.id} className="rounded-xl border border-[var(--border-color)] p-3">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-medium text-[var(--text-main)]">{exam.name}</span>
                        <Badge tone={exam.daysRemaining <= 7 ? 'warning' : 'neutral'}>
                          {exam.daysRemaining === 0 ? 'Today' : `${exam.daysRemaining}d`}
                        </Badge>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className="h-full rounded-full bg-[#10B981]"
                          style={{ width: `${exam.preparationPercent}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                        {exam.completedSelectedTopics}/{exam.totalSelectedTopics} topics completed ({exam.preparationPercent}%)
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
export default AnalyticsPage;
