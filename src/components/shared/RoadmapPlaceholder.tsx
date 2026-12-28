import { ArrowRight, Hammer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

interface RoadmapPlaceholderProps {
  title: string;
  phase: string;
  description: string;
  plannedItems: string[];
  note?: string;
}

export function RoadmapPlaceholder({
  title,
  phase,
  description,
  plannedItems,
  note,
}: RoadmapPlaceholderProps) {
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
            <Hammer className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-[var(--text-main)]">{title}</h2>
              <Badge tone="planned">{phase} · Planned</Badge>
            </div>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">
              Planned feature — not available in this release.
            </p>
          </div>
        </div>

        <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-subtle)]/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Planned capabilities
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-[var(--text-main)]">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6C5CE7]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {note && (
          <p className="text-xs text-[var(--text-muted)]">{note}</p>
        )}

        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6C5CE7] hover:underline"
          >
            Back to active dashboard & revision tracker
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
