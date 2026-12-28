import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronDown, ChevronRight, Layers, Play } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RevisionTracker } from '@/features/subjects/RevisionTracker';
import { useSubjects } from '@/hooks/useSubjects';
import { useToast } from '@/hooks/useToast';

export function RevisionPage() {
  const { subjects, updateTopic } = useSubjects();
  const { showToast } = useToast();
  const [localOpen, setLocalOpen] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const flaggedTopics = subjects.flatMap((subject) =>
    subject.units.flatMap((unit) =>
      unit.topics
        .filter((t) => t.status === 'needs_revision')
        .map((topic) => ({
          subjectId: subject.id,
          subjectName: subject.name,
          subjectColor: subject.color,
          unitId: unit.id,
          unitNumber: unit.number,
          unitTitle: unit.title,
          topicId: topic.id,
          topicTitle: topic.title,
        })),
    ),
  );

  const handleMarkCompleted = async (item: (typeof flaggedTopics)[number]) => {
    setBusyId(item.topicId);
    try {
      await updateTopic(item.subjectId, item.unitId, item.topicId, { status: 'completed' });
      showToast(`Marked “${item.topicTitle}” as completed.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update topic.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-main)] sm:text-[28px]">Revision</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Review syllabus topics flagged as Needs Revision, kept separate from your browser-only
          quick revision checklist.
        </p>
      </div>

      {/* Primary: Syllabus topics marked Needs Revision */}
      <Card className="rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-main)]">
                Syllabus Topics Marked Needs Revision
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Synced directly with your subjects and progress analytics.
              </p>
            </div>
          </div>
          <Badge tone={flaggedTopics.length > 0 ? 'warning' : 'success'}>
            {flaggedTopics.length} topic{flaggedTopics.length === 1 ? '' : 's'}
          </Badge>
        </div>

        {flaggedTopics.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-[var(--text-main)]">
              No syllabus topics currently marked Needs Revision.
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Open any subject and change a topic’s status to <strong>Needs Revision</strong> to
              queue it here.
            </p>
            <Link to="/subjects" className="mt-4 inline-flex">
              <Button variant="outline" size="sm">
                Browse Subjects
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--border-color)]">
            {flaggedTopics.map((item) => (
              <li
                key={`${item.subjectId}_${item.topicId}`}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.subjectColor }}
                      aria-hidden="true"
                    />
                    <Link
                      to={`/subjects/${item.subjectId}`}
                      className="truncate text-sm font-medium text-[var(--text-main)] hover:text-[#6C5CE7]"
                    >
                      {item.topicTitle}
                    </Link>
                    <Badge tone="warning">Unit {item.unitNumber}</Badge>
                  </div>
                  <p className="mt-0.5 pl-4.5 text-xs text-[var(--text-muted)]">
                    {item.subjectName} · {item.unitTitle}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 pl-4 sm:pl-0">
                  <Link to={`/focus?subjectId=${encodeURIComponent(item.subjectId)}`}>
                    <Button variant="secondary" size="sm" className="h-8 text-xs">
                      <Play className="h-3 w-3" aria-hidden="true" />
                      Start Revision
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === item.topicId}
                    onClick={() => void handleMarkCompleted(item)}
                    className="h-8 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    Mark Completed
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Secondary: Collapsible Browser-Only Local Revision Tracker */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setLocalOpen((v) => !v)}
          aria-expanded={localOpen}
          className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--surface-card)] px-5 py-3.5 text-left transition-colors hover:bg-[var(--surface-subtle)]/50 cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            {localOpen ? (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            )}
            <div>
              <span className="text-sm font-semibold text-[var(--text-main)]">
                Quick Local Checklist
              </span>
              <span className="ml-2 text-xs text-[var(--text-muted)]">
                Browser-only records (not merged with account syllabus totals)
              </span>
            </div>
          </div>
          <Badge tone="neutral">Browser only</Badge>
        </button>

        {localOpen && <RevisionTracker />}
      </div>
    </div>
  );
}
