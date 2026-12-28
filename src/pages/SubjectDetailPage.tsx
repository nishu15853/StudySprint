import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { SubjectFormModal } from '@/components/subjects/SubjectFormModal';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useSubjects } from '@/hooks/useSubjects';
import {
  TOPIC_STATUS_META,
  type TopicStatus,
  type UpdateSubjectPayload,
} from '@/types/subject';
import { cn } from '@/utils/cn';

type StatusFilter = 'all' | TopicStatus;

const STATUS_OPTIONS: TopicStatus[] = [
  'not_started',
  'in_progress',
  'completed',
  'needs_revision',
];

export function SubjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    subjects,
    loading,
    updateSubject,
    deleteSubject,
    addUnit,
    updateUnit,
    deleteUnit,
    addTopic,
    updateTopic,
    deleteTopic,
    reorderTopics,
  } = useSubjects();

  const subject = subjects.find((s) => s.id === id);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set());
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [addingUnit, setAddingUnit] = useState(false);
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newUnitNumber, setNewUnitNumber] = useState('');
  const [newTopicDrafts, setNewTopicDrafts] = useState<Record<string, string>>({});
  const [editingTopic, setEditingTopic] = useState<{ unitId: string; topicId: string; title: string } | null>(null);
  const [editingUnit, setEditingUnit] = useState<{ unitId: string; title: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (subject && expandedUnits.size === 0 && subject.units.length > 0) {
      setExpandedUnits(new Set(subject.units.map((u) => u.id)));
    }
  }, [subject, expandedUnits.size]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--text-muted)]">
        <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
        Loading subject…
      </div>
    );
  }

  if (!subject) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-lg font-semibold text-[var(--text-main)]">Subject not found</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          This subject may have been deleted or belongs to a different account.
        </p>
        <Link to="/subjects" className="mt-5 inline-flex">
          <Button variant="outline">Back to Subjects</Button>
        </Link>
      </Card>
    );
  }

  // Count topics across all statuses
  const counts: Record<StatusFilter, number> = {
    all: subject.totalTopics,
    not_started: 0,
    in_progress: 0,
    completed: 0,
    needs_revision: 0,
  };
  for (const unit of subject.units) {
    for (const topic of unit.topics) {
      counts[topic.status] += 1;
    }
  }

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  const toggleTopicDetails = (topicId: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  };

  const handleStatusChange = async (unitId: string, topicId: string, nextStatus: TopicStatus) => {
    setActionError(null);
    try {
      await updateTopic(subject.id, unitId, topicId, { status: nextStatus });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update topic status.');
    }
  };

  const handleAddTopic = async (unitId: string) => {
    const title = (newTopicDrafts[unitId] ?? '').trim();
    if (!title) return;
    setActionError(null);
    try {
      await addTopic(subject.id, unitId, { title });
      setNewTopicDrafts((prev) => ({ ...prev, [unitId]: '' }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add topic.');
    }
  };

  const handleAddUnit = async () => {
    if (!newUnitTitle.trim()) return;
    setActionError(null);
    try {
      const updated = await addUnit(subject.id, {
        number: newUnitNumber.trim() || String(subject.units.length + 1),
        title: newUnitTitle.trim(),
      });
      const added = updated.units[updated.units.length - 1];
      if (added) setExpandedUnits((prev) => new Set([...prev, added.id]));
      setNewUnitTitle('');
      setNewUnitNumber('');
      setAddingUnit(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add unit.');
    }
  };

  const handleDeleteSubject = async () => {
    if (!window.confirm(`Delete "${subject.name}" and all its syllabus data?`)) return;
    setActionError(null);
    try {
      await deleteSubject(subject.id);
      navigate('/subjects', { replace: true });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete subject.');
    }
  };

  const handleMoveTopic = async (unitId: string, index: number, direction: -1 | 1) => {
    const unit = subject.units.find((u) => u.id === unitId);
    if (!unit) return;
    const target = index + direction;
    if (target < 0 || target >= unit.topics.length) return;
    const ids = unit.topics.map((t) => t.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    setActionError(null);
    try {
      await reorderTopics(subject.id, unitId, ids);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not reorder topics.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div>
        <Link
          to="/subjects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Subjects
        </Link>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: subject.color }}
                aria-hidden="true"
              />
              {subject.code && (
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  {subject.code}
                </span>
              )}
              {subject.courseCategory && <Badge tone="neutral">{subject.courseCategory}</Badge>}
              {subject.semester && <Badge tone="neutral">{subject.semester}</Badge>}
              {typeof subject.credits === 'number' && (
                <Badge tone="primary">{subject.credits} credits</Badge>
              )}
              {subject.ltp && <Badge tone="neutral">L-T-P {subject.ltp}</Badge>}
              {typeof subject.totalHours === 'number' && (
                <Badge tone="neutral">{subject.totalHours} hours</Badge>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[var(--text-main)] sm:text-3xl">
              {subject.name}
            </h1>
            {subject.description && (
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
                {subject.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </Button>
              <Button variant="danger" size="sm" onClick={() => void handleDeleteSubject()}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ProgressRing
              value={subject.progressPercent}
              size={92}
              strokeWidth={8}
              label={`Overall progress ${subject.progressPercent}%`}
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-main)]">
                {subject.completedTopics} / {subject.totalTopics}
              </p>
              <p className="text-xs text-[var(--text-muted)]">topics completed</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {subject.units.length} unit{subject.units.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Status filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter topics by status"
          className="flex flex-wrap gap-1.5 rounded-xl bg-[var(--surface-subtle)] p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'not_started', label: 'Not Started' },
              { id: 'in_progress', label: 'In Progress' },
              { id: 'completed', label: 'Completed' },
              { id: 'needs_revision', label: 'Needs Revision' },
            ] as const
          ).map((item) => {
            const active = statusFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(item.id)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  active
                    ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]',
                )}
              >
                {item.label} ({counts[item.id]})
              </button>
            );
          })}
        </div>

        <Button variant="outline" size="sm" onClick={() => setAddingUnit((v) => !v)}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Unit
        </Button>
      </div>

      {/* Add Unit inline form */}
      {addingUnit && (
        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="w-24">
            <label htmlFor="new-unit-num" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
              Unit #
            </label>
            <input
              id="new-unit-num"
              type="text"
              value={newUnitNumber}
              onChange={(e) => setNewUnitNumber(e.target.value)}
              placeholder={String(subject.units.length + 1)}
              className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="new-unit-title" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
              Unit title
            </label>
            <input
              id="new-unit-title"
              type="text"
              value={newUnitTitle}
              onChange={(e) => setNewUnitTitle(e.target.value)}
              placeholder="e.g. Graph Theory"
              className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void handleAddUnit()}>
              Add
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAddingUnit(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Units list */}
      {subject.units.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No units in this subject yet. Add a unit above to start tracking topics.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {subject.units.map((unit) => {
            const unitCompleted = unit.topics.filter((t) => t.status === 'completed').length;
            const unitPct =
              unit.topics.length > 0 ? Math.round((unitCompleted / unit.topics.length) * 100) : 0;
            const visibleTopics =
              statusFilter === 'all'
                ? unit.topics
                : unit.topics.filter((t) => t.status === statusFilter);
            const isExpanded = expandedUnits.has(unit.id);
            const isEditingThisUnit = editingUnit?.unitId === unit.id;

            return (
              <Card key={unit.id} className="overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-[var(--border-color)] bg-[var(--surface-subtle)]/35 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleUnit(unit.id)}
                      aria-expanded={isExpanded}
                      aria-label={isExpanded ? `Collapse unit ${unit.number}` : `Expand unit ${unit.number}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase text-[#6C5CE7]">
                          Unit {unit.number}
                        </span>
                        {typeof unit.hours === 'number' && (
                          <span className="rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                            {unit.hours} hours
                          </span>
                        )}
                      </div>
                      {isEditingThisUnit ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!editingUnit.title.trim()) return;
                            await updateUnit(subject.id, unit.id, { title: editingUnit.title.trim() });
                            setEditingUnit(null);
                          }}
                          className="mt-1 flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={editingUnit.title}
                            onChange={(e) => setEditingUnit({ ...editingUnit, title: e.target.value })}
                            className="h-8 flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)] px-2 text-sm text-[var(--text-main)]"
                          />
                          <Button type="submit" size="sm">
                            Save
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingUnit(null)}>
                            Cancel
                          </Button>
                        </form>
                      ) : (
                        <h2 className="truncate text-base font-semibold text-[var(--text-main)]">
                          {unit.title}
                        </h2>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pl-9 sm:pl-0">
                    <div className="w-28">
                      <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>
                          {unitCompleted}/{unit.topics.length}
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--text-main)]">
                          {unitPct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${unitPct}%`, backgroundColor: subject.color }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingUnit({ unitId: unit.id, title: unit.title })}
                      aria-label={`Rename unit ${unit.number}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete Unit ${unit.number} (${unit.title})?`)) return;
                        await deleteUnit(subject.id, unit.id);
                      }}
                      aria-label={`Delete unit ${unit.number}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-2 p-4">
                    {visibleTopics.length === 0 ? (
                      <p className="py-2 text-xs text-[var(--text-muted)]">
                        {unit.topics.length === 0
                          ? 'No topics added to this unit yet.'
                          : 'No topics in this unit match the selected status filter.'}
                      </p>
                    ) : (
                      visibleTopics.map((topic) => {
                        const originalIdx = unit.topics.findIndex((t) => t.id === topic.id);
                        const meta = TOPIC_STATUS_META[topic.status];
                        const isEditingThisTopic =
                          editingTopic?.unitId === unit.id &&
                          editingTopic.topicId === topic.id;

                        return (
                          <div
                            key={topic.id}
                            className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/50 px-3.5 py-2.5 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 flex-1">
                              {isEditingThisTopic ? (
                                <form
                                  onSubmit={async (e) => {
                                    e.preventDefault();
                                    if (!editingTopic.title.trim()) return;
                                    await updateTopic(subject.id, unit.id, topic.id, {
                                      title: editingTopic.title.trim(),
                                    });
                                    setEditingTopic(null);
                                  }}
                                  className="flex items-center gap-2"
                                >
                                  <input
                                    type="text"
                                    value={editingTopic.title}
                                    onChange={(e) =>
                                      setEditingTopic({ ...editingTopic, title: e.target.value })
                                    }
                                    className="h-8 flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)] px-2 text-sm text-[var(--text-main)]"
                                  />
                                  <Button type="submit" size="sm">
                                    Save
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setEditingTopic(null)}
                                  >
                                    Cancel
                                  </Button>
                                </form>
                              ) : (
                                <>
                                  <div className="flex flex-wrap items-center gap-2">
                                    {(topic.originalDescription || topic.subtopics.length > 0) && (
                                      <button
                                        type="button"
                                        onClick={() => toggleTopicDetails(topic.id)}
                                        aria-expanded={expandedTopics.has(topic.id)}
                                        aria-label={
                                          expandedTopics.has(topic.id)
                                            ? `Hide details for ${topic.title}`
                                            : `Show details for ${topic.title}`
                                        }
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                                      >
                                        {expandedTopics.has(topic.id) ? (
                                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                        ) : (
                                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                        )}
                                      </button>
                                    )}
                                    <span
                                      className={cn(
                                        'text-sm font-medium',
                                        topic.status === 'completed'
                                          ? 'text-[var(--text-muted)] line-through'
                                          : 'text-[var(--text-main)]',
                                      )}
                                    >
                                      {topic.title}
                                    </span>
                                    {topic.subtopics.length > 0 && !expandedTopics.has(topic.id) && (
                                      <button
                                        type="button"
                                        onClick={() => toggleTopicDetails(topic.id)}
                                        className="rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                                      >
                                        {topic.subtopics.length} subtopic{topic.subtopics.length === 1 ? '' : 's'}
                                      </button>
                                    )}
                                    {topic.flaggedForReview && (
                                      <Badge tone="warning">Needs review</Badge>
                                    )}
                                  </div>
                                  {expandedTopics.has(topic.id) &&
                                    (topic.originalDescription || topic.subtopics.length > 0) && (
                                      <div className="mt-2 ml-6 space-y-2 rounded-lg border border-[var(--border-color)] bg-white p-2.5 text-xs">
                                        {topic.originalDescription && (
                                          <p className="leading-relaxed text-[var(--text-muted)]">
                                            {topic.originalDescription}
                                          </p>
                                        )}
                                        {topic.subtopics.length > 0 && (
                                          <ul className="flex flex-wrap gap-1.5">
                                            {topic.subtopics.map((sub, sIdx) => (
                                              <li
                                                key={`${topic.id}_sub_${sIdx}`}
                                                className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-main)]"
                                              >
                                                {sub}
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </div>
                                    )}
                                </>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <select
                                value={topic.status}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    unit.id,
                                    topic.id,
                                    e.target.value as TopicStatus,
                                  )
                                }
                                aria-label={`Status for ${topic.title}`}
                                className={cn(
                                  'h-8 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)] px-2 text-xs font-medium text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none',
                                  meta.tone === 'success' && 'border-emerald-500/40 text-emerald-700',
                                  meta.tone === 'warning' && 'border-amber-500/40 text-amber-700',
                                  meta.tone === 'primary' && 'border-[#6C5CE7]/40 text-[#5B4BD6]',
                                )}
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {TOPIC_STATUS_META[opt].label}
                                  </option>
                                ))}
                              </select>

                              {statusFilter === 'all' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={originalIdx <= 0}
                                    onClick={() => void handleMoveTopic(unit.id, originalIdx, -1)}
                                    aria-label={`Move ${topic.title} up`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={originalIdx >= unit.topics.length - 1}
                                    onClick={() => void handleMoveTopic(unit.id, originalIdx, 1)}
                                    aria-label={`Move ${topic.title} down`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingTopic({ unitId: unit.id, topicId: topic.id, title: topic.title })
                                }
                                aria-label={`Rename ${topic.title}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Delete topic "${topic.title}"?`)) return;
                                  await deleteTopic(subject.id, unit.id, topic.id);
                                }}
                                aria-label={`Delete ${topic.title}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}

                    {/* Quick add topic */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleAddTopic(unit.id);
                      }}
                      className="flex gap-2 pt-2"
                    >
                      <input
                        type="text"
                        value={newTopicDrafts[unit.id] ?? ''}
                        onChange={(e) =>
                          setNewTopicDrafts((prev) => ({ ...prev, [unit.id]: e.target.value }))
                        }
                        placeholder="Add a topic to this unit…"
                        aria-label={`Add topic to unit ${unit.number}`}
                        className="h-9 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none"
                      />
                      <Button type="submit" size="sm" variant="secondary">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add
                      </Button>
                    </form>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <SubjectFormModal
        open={editModalOpen}
        mode="edit"
        initialSubject={subject}
        onClose={() => setEditModalOpen(false)}
        onSubmit={async (payload) => {
          await updateSubject(subject.id, payload as UpdateSubjectPayload);
        }}
      />
    </div>
  );
}
