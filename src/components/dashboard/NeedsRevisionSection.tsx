import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, Play } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { AcademicSubject } from '@/types/subject';

export interface RevisionTopicRef {
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  unitId: string;
  unitNumber: string;
  unitTitle: string;
  topicId: string;
  topicTitle: string;
}

interface NeedsRevisionSectionProps {
  subjects: AcademicSubject[];
  localTopicCount: number;
  onMarkCompleted: (item: RevisionTopicRef) => Promise<void>;
}

export function NeedsRevisionSection({
  subjects,
  localTopicCount,
  onMarkCompleted,
}: NeedsRevisionSectionProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const items: RevisionTopicRef[] = [];
  for (const subject of subjects) {
    for (const unit of subject.units) {
      for (const topic of unit.topics) {
        if (topic.status === 'needs_revision') {
          items.push({
            subjectId: subject.id,
            subjectName: subject.name,
            subjectColor: subject.color,
            unitId: unit.id,
            unitNumber: unit.number,
            unitTitle: unit.title,
            topicId: topic.id,
            topicTitle: topic.title,
          });
        }
      }
    }
  }

  // Don't force an unnecessary section when no revision items exist anywhere
  if (items.length === 0 && localTopicCount === 0) return null;

  const handleComplete = async (item: RevisionTopicRef) => {
    setBusyId(item.topicId);
    try {
      await onMarkCompleted(item);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="rounded-[20px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-main)]">Needs Revision</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {items.length > 0
                ? `${items.length} syllabus topic${items.length === 1 ? '' : 's'} flagged for review`
                : `${localTopicCount} topic${localTopicCount === 1 ? '' : 's'} in your browser-only revision list`}
            </p>
          </div>
        </div>

        <Link
          to="/revision"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C5CE7] hover:underline"
        >
          Open Revision
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {items.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--border-color)]">
          {items.slice(0, 4).map((item) => (
            <li
              key={`${item.subjectId}_${item.topicId}`}
              className="flex flex-col justify-between gap-3 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.subjectColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-medium text-[var(--text-main)]">
                    {item.topicTitle}
                  </span>
                  <Badge tone="warning">Unit {item.unitNumber}</Badge>
                </div>
                <p className="mt-0.5 truncate pl-4 text-xs text-[var(--text-muted)]">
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
                  onClick={() => void handleComplete(item)}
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
  );
}
