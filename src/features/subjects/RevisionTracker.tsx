import { useRef, useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { useStudy } from '@/hooks/useStudy';
import { RevisionFilter } from '@/types/studyos';
import { cn } from '@/utils/cn';

const FILTER_OPTIONS: Array<{ id: RevisionFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'todo', label: 'To revise' },
  { id: 'completed', label: 'Completed' },
];

export function RevisionTracker() {
  const {
    state,
    storageAvailable,
    addRevisionTopic,
    toggleRevisionTopic,
    deleteRevisionTopic,
  } = useStudy();
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [filter, setFilter] = useState<RevisionFilter>('all');
  const [notice, setNotice] = useState('');
  const topicInputRef = useRef<HTMLInputElement>(null);

  const topics = state.revisionTopics;
  const completedCount = topics.filter((topic) => topic.done).length;
  const progress = topics.length > 0 ? Math.round((completedCount / topics.length) * 100) : 0;

  const visibleTopics = topics.filter((topic) => {
    if (filter === 'todo') return !topic.done;
    if (filter === 'completed') return topic.done;
    return true;
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addRevisionTopic(title, course);
    if (!result.ok) {
      setNotice(result.error ?? 'Enter both a topic and a subject.');
      return;
    }
    setTitle('');
    setCourse('');
    setFilter('all');
    setNotice('');
    topicInputRef.current?.focus();
  };

  const handleDelete = (id: string, topicTitle: string) => {
    if (window.confirm(`Delete “${topicTitle}”?`)) {
      deleteRevisionTopic(id);
    }
  };

  const emptyMessage =
    filter === 'all'
      ? 'Add a topic to start your revision list.'
      : filter === 'todo'
        ? 'No topics left to revise.'
        : 'No completed topics yet.';

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-color)] pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--text-main)]">Revision Tracker</h2>
            <Badge tone="neutral">Quick local tracker</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {completedCount} of {topics.length} topic{topics.length === 1 ? '' : 's'} completed
            across all filters.
          </p>
        </div>
        <ProgressRing
          value={progress}
          size={72}
          strokeWidth={7}
          label={`${progress}% of revision topics completed`}
        />
      </div>

      {/* Add topic form */}
      <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1.5fr_1fr_auto] sm:items-end" noValidate>
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="revision-topic-input"
              className="text-xs font-semibold text-[var(--text-main)]"
            >
              Topic
            </label>
            <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
              {90 - title.length} left
            </span>
          </div>
          <input
            ref={topicInputRef}
            id="revision-topic-input"
            type="text"
            required
            maxLength={90}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (notice) setNotice('');
            }}
            placeholder="e.g. Prim’s algorithm"
            className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
        </div>

        <div className="min-w-0">
          <label
            htmlFor="revision-subject-input"
            className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]"
          >
            Subject
          </label>
          <input
            id="revision-subject-input"
            type="text"
            required
            maxLength={40}
            value={course}
            onChange={(event) => {
              setCourse(event.target.value);
              if (notice) setNotice('');
            }}
            placeholder="e.g. DAA"
            className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
          />
        </div>

        <Button type="submit" size="md" className="h-10 w-full justify-center sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add topic
        </Button>
      </form>

      {/* Filter tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter revision topics" className="inline-flex rounded-xl bg-[var(--surface-subtle)] p-1">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(opt.id)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          {storageAvailable
            ? 'Saved locally in this browser'
            : 'Storage unavailable — changes may be lost on reload'}
        </p>
      </div>

      {notice && (
        <p role="status" className="mt-3 text-xs font-medium text-amber-600">
          {notice}
        </p>
      )}

      {/* List */}
      {visibleTopics.length === 0 ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-dashed border-[var(--border-color)] px-4 py-8 text-center text-sm text-[var(--text-muted)]"
        >
          {emptyMessage}
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {visibleTopics.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/50 px-3.5 py-3 transition-colors hover:border-[#6C5CE7]/30"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={item.done}
                aria-label={item.done ? `Mark ${item.title} as not completed` : `Mark ${item.title} as completed`}
                onClick={() => toggleRevisionTopic(item.id)}
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                  item.done
                    ? 'border-[#10B981] bg-[#10B981] text-white'
                    : 'border-slate-300 bg-[var(--surface-card)] hover:border-[#6C5CE7]',
                )}
              >
                {item.done && <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-[#6C5CE7]">
                    {item.course}
                  </span>
                  {item.isSample && (
                    <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                      Sample
                    </span>
                  )}
                </div>
                <p
                  className={cn(
                    'mt-0.5 text-sm font-medium break-words',
                    item.done
                      ? 'text-[var(--text-muted)] line-through'
                      : 'text-[var(--text-main)]',
                  )}
                >
                  {item.title}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(item.id, item.title)}
                aria-label={`Delete ${item.title}`}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
