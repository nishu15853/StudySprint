import { BarChart3, Layers } from 'lucide-react';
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
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { FocusSession } from '@/types/productivity';
import { formatMinutesCompact, toLocalDateKey } from '@/utils/date';

interface DashboardAnalyticsRowProps {
  focusSessions: FocusSession[];
  distribution: {
    completed: number;
    inProgress: number;
    needsRevision: number;
    notStarted: number;
    total: number;
  };
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function DashboardAnalyticsRow({
  focusSessions,
  distribution,
}: DashboardAnalyticsRowProps) {
  // Build Monday -> Sunday bar data for the current local week
  const today = new Date();
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset);

  const minutesByDay = new Map<string, number>();
  for (const s of focusSessions) {
    const key = toLocalDateKey(s.endedAt);
    if (!key) continue;
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + s.focusedSeconds / 60);
  }

  const weeklyData = WEEKDAY_LABELS.map((label, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const key = toLocalDateKey(d);
    return {
      day: label,
      minutes: Math.round(minutesByDay.get(key) ?? 0),
    };
  });

  const weeklyTotalMin = weeklyData.reduce((sum, item) => sum + item.minutes, 0);

  const pieSlices = [
    { name: 'Completed', value: distribution.completed, color: '#6C5CE7' },
    { name: 'In Progress', value: distribution.inProgress, color: '#14B8A6' },
    { name: 'Needs Revision', value: distribution.needsRevision, color: '#F59E0B' },
    { name: 'Not Started', value: distribution.notStarted, color: '#CBD5E1' },
  ].filter((slice) => slice.value > 0);

  const overallPct =
    distribution.total > 0
      ? Math.round((distribution.completed / distribution.total) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
      {/* Weekly Study Activity Bar Chart */}
      <Card className="rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
              Weekly Study Activity
            </h2>
          </div>
          <Badge tone="primary">Total: {formatMinutesCompact(weeklyTotalMin)}</Badge>
        </div>

        {weeklyTotalMin === 0 ? (
          <div className="mt-5 flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-color)] px-4 text-center">
            <p className="text-sm font-medium text-[var(--text-main)]">No focus sessions this week</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Complete a Focus Timer session to see your Monday–Sunday study bar chart.
            </p>
          </div>
        ) : (
          <div className="mt-5 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  tickFormatter={(v: number) => (v >= 60 ? `${Math.round(v / 60)}h` : `${v}m`)}
                />
                <Tooltip
                  cursor={{ fill: 'rgb(108 92 231 / 0.08)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--surface-card)',
                    color: 'var(--text-main)',
                    fontSize: 12,
                  }}
                  formatter={(value) => [formatMinutesCompact(Number(value ?? 0)), 'Focused']}
                />
                <Bar dataKey="minutes" fill="#8B5CF6" radius={[8, 8, 4, 4]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Syllabus Distribution Doughnut Chart */}
      <Card className="rounded-[20px] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
            Syllabus Distribution
          </h2>
        </div>

        {distribution.total === 0 ? (
          <div className="mt-5 flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-color)] px-4 text-center">
            <p className="text-sm font-medium text-[var(--text-main)]">No syllabus topics yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Import a syllabus or add topics to track status distribution here.
            </p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-48 w-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieSlices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="64%"
                    outerRadius="88%"
                    paddingAngle={pieSlices.length > 1 ? 2 : 0}
                    strokeWidth={0}
                  >
                    {pieSlices.map((slice) => (
                      <Cell key={slice.name} fill={slice.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--surface-card)',
                      color: 'var(--text-main)',
                      fontSize: 12,
                    }}
                    formatter={(val, name) => [`${val} topic${Number(val) === 1 ? '' : 's'}`, String(name)]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-[var(--font-display)] text-xl font-bold tabular-nums text-[var(--text-main)]">
                  {overallPct}%
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {distribution.completed} of {distribution.total} topics
                </span>
              </div>
            </div>

            <ul className="w-full flex-1 space-y-2.5 text-xs">
              {[
                { label: 'Completed', value: distribution.completed, color: '#6C5CE7' },
                { label: 'In Progress', value: distribution.inProgress, color: '#14B8A6' },
                { label: 'Needs Revision', value: distribution.needsRevision, color: '#F59E0B' },
                { label: 'Not Started', value: distribution.notStarted, color: '#CBD5E1' },
              ].map((row) => {
                const pct =
                  distribution.total > 0
                    ? Math.round((row.value / distribution.total) * 100)
                    : 0;
                return (
                  <li key={row.label} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[var(--text-main)]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.color }}
                        aria-hidden="true"
                      />
                      {row.label}
                    </span>
                    <span className="tabular-nums text-[var(--text-muted)]">
                      <strong className="font-semibold text-[var(--text-main)]">
                        {row.value}
                      </strong>{' '}
                      ({pct}%)
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
