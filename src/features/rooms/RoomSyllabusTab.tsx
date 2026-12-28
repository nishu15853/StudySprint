import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useSubjects } from '@/hooks/useSubjects';
import { roomService } from '@/services/roomService';
import type { SharedSyllabusView } from '@/types/room';
import { TOPIC_STATUS_META, type TopicStatus } from '@/types/subject';

interface RoomSyllabusTabProps {
  roomId: string;
  isOwner: boolean;
  syllabus: SharedSyllabusView | null;
  onUpdate: (next: SharedSyllabusView | null) => void;
}

const STATUS_OPTIONS: TopicStatus[] = [
  'not_started',
  'in_progress',
  'completed',
  'needs_revision',
];

export function RoomSyllabusTab({ roomId, isOwner, syllabus, onUpdate }: RoomSyllabusTabProps) {
  const { subjects } = useSubjects();
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [confirmingShare, setConfirmingShare] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(
    () => new Set(syllabus?.units.map((u) => u.id) ?? []),
  );
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);

  const handleShareConfirmed = async () => {
    if (!selectedSubjectId) return;
    setSharing(true);
    setError(null);
    try {
      const updated = await roomService.shareSyllabus(roomId, selectedSubjectId);
      onUpdate(updated);
      setExpandedUnits(new Set(updated.units.map((u) => u.id)));
      setConfirmingShare(false);
      setSelectedSubjectId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not share syllabus.');
    } finally {
      setSharing(false);
    }
  };

  const handleProgressChange = async (topicId: string, status: TopicStatus) => {
    setError(null);
    try {
      const updated = await roomService.updateMyTopicProgress(roomId, topicId, status);
      onUpdate(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update topic progress.');
    }
  };

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isOwner && (
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--text-main)]">
              {syllabus ? 'Replace shared syllabus from a personal subject' : 'Share a personal subject syllabus'}
            </h3>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Copies only unit and topic structure. Personal progress and private notes are never
            copied, and edits here never modify your personal subject.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setConfirmingShare(false);
              }}
              aria-label="Select a personal subject to share"
              className="h-10 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
            >
              <option value="">Select one of your subjects…</option>
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name} ({subj.units.length} units, {subj.totalTopics} topics)
                </option>
              ))}
            </select>
            <Button
              size="md"
              variant="outline"
              disabled={!selectedSubjectId}
              onClick={() => setConfirmingShare(true)}
            >
              Preview & Share
            </Button>
          </div>

          {confirmingShare && selectedSubject && (
            <div className="mt-4 rounded-xl border border-[#6C5CE7]/30 bg-[#6C5CE7]/5 p-4 text-sm">
              <p className="font-semibold text-[var(--text-main)]">
                Confirm sharing copy of “{selectedSubject.name}”
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Will copy {selectedSubject.units.length} unit(s) and {selectedSubject.totalTopics}{' '}
                topic(s). Your personal completion progress will NOT be shared.
                {syllabus ? ' Existing room progress records will be reset for the new syllabus.' : ''}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void handleShareConfirmed()} disabled={sharing}>
                  {sharing ? 'Sharing…' : 'Confirm & Share Copy'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmingShare(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {!syllabus ? (
        <Card className="p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[var(--text-main)]">
            No shared syllabus yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {isOwner
              ? 'Select a personal subject above to share a clean copy with your study room.'
              : 'Wait for the room owner to share a syllabus.'}
          </p>
        </Card>
      ) : (
        <>
          <Card className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-main)]">{syllabus.title}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {syllabus.code ? `${syllabus.code} · ` : ''}
                  {syllabus.units.length} units · {syllabus.totalTopics} topics
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2.5">
                  <ProgressRing value={syllabus.myProgressPercent} size={58} strokeWidth={6} label="My progress" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--text-main)]">My progress</p>
                    <p className="text-[var(--text-muted)]">
                      {syllabus.myCompletedTopics}/{syllabus.totalTopics} done
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <ProgressRing value={syllabus.groupProgressPercent} size={58} strokeWidth={6} label="Group progress" />
                  <div className="text-xs">
                    <p className="font-semibold text-[var(--text-main)]">Group avg</p>
                    <p className="text-[var(--text-muted)]">
                      {syllabus.memberCount} member{syllabus.memberCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            {syllabus.units.map((unit) => {
              const isOpen = expandedUnits.has(unit.id);
              const myDone = unit.topics.filter((t) => t.myStatus === 'completed').length;
              return (
                <Card key={unit.id} className="overflow-hidden">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--surface-subtle)]/35 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleUnit(unit.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                      )}
                      <span className="font-mono text-[11px] font-semibold uppercase text-[#6C5CE7]">
                        Unit {unit.number}
                      </span>
                      <span className="truncate text-sm font-semibold text-[var(--text-main)]">
                        {unit.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">
                        My: {myDone}/{unit.topics.length}
                      </Badge>
                      {isOwner && (
                        <button
                          type="button"
                          aria-label={`Delete shared unit ${unit.number}`}
                          onClick={async () => {
                            if (!window.confirm(`Delete shared Unit ${unit.number}?`)) return;
                            const updated = await roomService.deleteSharedUnit(roomId, unit.id);
                            onUpdate(updated);
                          }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="space-y-2 p-4">
                      {unit.topics.map((topic) => (
                        <div
                          key={topic.id}
                          className="flex flex-col gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/50 px-3.5 py-2.5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[var(--text-main)]">{topic.title}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              Group completion: {topic.groupCompletedCount}/{topic.groupMemberCount} members ({topic.groupPercent}%)
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={topic.myStatus}
                              aria-label={`My status for ${topic.title}`}
                              onChange={(e) =>
                                void handleProgressChange(topic.id, e.target.value as TopicStatus)
                              }
                              className="h-8 rounded-lg border border-[var(--border-color)] bg-[var(--surface-card)] px-2 text-xs text-[var(--text-main)]"
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {TOPIC_STATUS_META[opt].label}
                                </option>
                              ))}
                            </select>
                            {isOwner && (
                              <button
                                type="button"
                                aria-label={`Delete topic ${topic.title}`}
                                onClick={async () => {
                                  if (!window.confirm(`Delete shared topic "${topic.title}"?`)) return;
                                  const updated = await roomService.deleteSharedTopic(roomId, unit.id, topic.id);
                                  onUpdate(updated);
                                }}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      {isOwner && (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const draft = (topicDrafts[unit.id] ?? '').trim();
                            if (!draft) return;
                            const updated = await roomService.addSharedTopic(roomId, unit.id, { title: draft });
                            onUpdate(updated);
                            setTopicDrafts((prev) => ({ ...prev, [unit.id]: '' }));
                          }}
                          className="flex gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={topicDrafts[unit.id] ?? ''}
                            onChange={(e) =>
                              setTopicDrafts((prev) => ({ ...prev, [unit.id]: e.target.value }))
                            }
                            placeholder="Add shared topic…"
                            className="h-9 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-main)]"
                          />
                          <Button type="submit" size="sm" variant="secondary">
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add
                          </Button>
                        </form>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}

            {isOwner && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newUnitTitle.trim()) return;
                  const updated = await roomService.addSharedUnit(roomId, { title: newUnitTitle.trim() });
                  onUpdate(updated);
                  const latest = updated.units[updated.units.length - 1];
                  if (latest) setExpandedUnits((prev) => new Set([...prev, latest.id]));
                  setNewUnitTitle('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newUnitTitle}
                  onChange={(e) => setNewUnitTitle(e.target.value)}
                  placeholder="Add new shared unit title…"
                  className="h-9 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-xs text-[var(--text-main)]"
                />
                <Button type="submit" size="sm" variant="outline">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Unit
                </Button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
}
