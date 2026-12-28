import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  FileText,
  GitMerge,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Scissors,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SUBJECT_COLORS } from '@/types/subject';
import type { ParsedSubject, ParsedSubtopic, ParsedTopic, ParsedUnit } from '@/types/syllabus';
import { cn } from '@/utils/cn';

function makeLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface SyllabusPreviewProps {
  subjects: ParsedSubject[];
  subjectColors: Record<string, string>;
  warnings: string[];
  university?: string;
  degree?: string;
  semester?: string;
  saving: boolean;
  hasPdfPreview: boolean;
  onChangeSubjects: (next: ParsedSubject[]) => void;
  onChangeColor: (subjectId: string, color: string) => void;
  onJumpToPage?: (page: number) => void;
  onCancel: () => void;
  onReanalyze?: () => void;
  onImportSelected: () => void;
}

export function SyllabusPreview({
  subjects,
  subjectColors,
  warnings,
  university,
  degree,
  semester,
  saving,
  hasPdfPreview,
  onChangeSubjects,
  onChangeColor,
  onJumpToPage,
  onCancel,
  onReanalyze,
  onImportSelected,
}: SyllabusPreviewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(
    () => new Set(subjects.slice(0, 1).map((s) => s.id)),
  );
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(() => {
    const first = subjects[0];
    if (!first) return new Set();
    return new Set(first.units.slice(0, 2).map((u) => u.id));
  });
  // Topic descriptions and subtopics stay collapsed initially for scannability
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingTopicKey, setEditingTopicKey] = useState<string | null>(null);
  const [splittingTopic, setSplittingTopic] = useState<{
    subjectId: string;
    unitId: string;
    topicId: string;
    draft: string;
  } | null>(null);
  const [newSubtopicDrafts, setNewSubtopicDrafts] = useState<Record<string, string>>({});

  // Aggregated stats
  const stats = useMemo(() => {
    let units = 0;
    let mainTopics = 0;
    let subtopics = 0;
    let reviewCount = 0;
    let selectedCount = 0;

    for (const s of subjects) {
      if (s.selected) selectedCount += 1;
      if (s.reviewRequired) reviewCount += 1;
      units += s.units.length;
      for (const u of s.units) {
        if (u.reviewRequired) reviewCount += 1;
        mainTopics += u.topics.length;
        for (const t of u.topics) {
          subtopics += t.subtopics.length;
          if (t.reviewRequired) reviewCount += 1;
        }
      }
    }
    return { subjects: subjects.length, units, mainTopics, subtopics, reviewCount, selectedCount };
  }, [subjects]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = (subject: ParsedSubject, unit?: ParsedUnit, topic?: ParsedTopic): boolean => {
    if (!normalizedQuery) return true;
    if (topic) {
      return (
        topic.title.toLowerCase().includes(normalizedQuery) ||
        topic.originalDescription.toLowerCase().includes(normalizedQuery) ||
        topic.subtopics.some((st) => st.title.toLowerCase().includes(normalizedQuery))
      );
    }
    if (unit) {
      return (
        unit.title.toLowerCase().includes(normalizedQuery) ||
        `unit ${unit.number}`.includes(normalizedQuery) ||
        unit.topics.some((t) => matchesSearch(subject, unit, t))
      );
    }
    return (
      subject.name.toLowerCase().includes(normalizedQuery) ||
      subject.code.toLowerCase().includes(normalizedQuery) ||
      subject.units.some((u) => matchesSearch(subject, u))
    );
  };

  const toggleInSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedSubjects(new Set(subjects.map((s) => s.id)));
    setExpandedUnits(new Set(subjects.flatMap((s) => s.units.map((u) => u.id))));
  };

  const collapseAll = () => {
    setExpandedSubjects(new Set());
    setExpandedUnits(new Set());
    setExpandedTopics(new Set());
  };

  const setAllSelected = (selected: boolean) => {
    onChangeSubjects(subjects.map((s) => ({ ...s, selected })));
  };

  const updateSubject = (subjectId: string, updater: (s: ParsedSubject) => ParsedSubject) => {
    onChangeSubjects(subjects.map((s) => (s.id === subjectId ? updater(s) : s)));
  };

  const addSubject = () => {
    const newId = makeLocalId('subject');
    const newUnitId = makeLocalId('unit');
    const nextColor = SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length].value;
    onChangeColor(newId, nextColor);
    const created: ParsedSubject = {
      id: newId,
      name: 'New Subject',
      code: '',
      university,
      degree,
      semester,
      sourcePages: [],
      units: [
        {
          id: newUnitId,
          number: '1',
          title: 'Introduction',
          topics: [],
          reviewRequired: false,
        },
      ],
      reviewRequired: false,
      selected: true,
    };
    onChangeSubjects([...subjects, created]);
    setExpandedSubjects((prev) => new Set([...prev, newId]));
    setExpandedUnits((prev) => new Set([...prev, newUnitId]));
    setEditingSubjectId(newId);
  };

  const removeSubject = (subjectId: string) => {
    onChangeSubjects(subjects.filter((s) => s.id !== subjectId));
  };

  const addUnit = (subjectId: string) => {
    const unitId = makeLocalId('unit');
    updateSubject(subjectId, (s) => ({
      ...s,
      units: [
        ...s.units,
        {
          id: unitId,
          number: String(s.units.length + 1),
          title: `Unit ${s.units.length + 1}`,
          topics: [],
          reviewRequired: false,
        },
      ],
    }));
    setExpandedSubjects((prev) => new Set([...prev, subjectId]));
    setExpandedUnits((prev) => new Set([...prev, unitId]));
  };

  const updateUnit = (subjectId: string, unitId: string, updater: (u: ParsedUnit) => ParsedUnit) => {
    updateSubject(subjectId, (s) => ({
      ...s,
      units: s.units.map((u) => (u.id === unitId ? updater(u) : u)),
    }));
  };

  const removeUnit = (subjectId: string, unitId: string) => {
    updateSubject(subjectId, (s) => ({
      ...s,
      units: s.units.filter((u) => u.id !== unitId),
    }));
  };

  const addTopic = (subjectId: string, unitId: string) => {
    const topicId = makeLocalId('topic');
    updateUnit(subjectId, unitId, (u) => ({
      ...u,
      reviewRequired: false,
      topics: [
        ...u.topics,
        {
          id: topicId,
          title: 'New topic',
          originalDescription: '',
          subtopics: [],
          sourcePage: u.sourcePage,
          reviewRequired: false,
        },
      ],
    }));
    setExpandedUnits((prev) => new Set([...prev, unitId]));
    setEditingTopicKey(topicId);
  };

  const updateTopic = (
    subjectId: string,
    unitId: string,
    topicId: string,
    updater: (t: ParsedTopic) => ParsedTopic,
  ) => {
    updateUnit(subjectId, unitId, (u) => ({
      ...u,
      topics: u.topics.map((t) => (t.id === topicId ? updater(t) : t)),
    }));
  };

  const removeTopic = (subjectId: string, unitId: string, topicId: string) => {
    updateUnit(subjectId, unitId, (u) => ({
      ...u,
      topics: u.topics.filter((t) => t.id !== topicId),
    }));
  };

  const moveTopic = (subjectId: string, unitId: string, index: number, direction: -1 | 1) => {
    updateUnit(subjectId, unitId, (u) => {
      const target = index + direction;
      if (target < 0 || target >= u.topics.length) return u;
      const copy = [...u.topics];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...u, topics: copy };
    });
  };

  const moveTopicToUnit = (
    subjectId: string,
    fromUnitId: string,
    topicId: string,
    toUnitId: string,
  ) => {
    if (fromUnitId === toUnitId) return;
    updateSubject(subjectId, (s) => {
      const sourceUnit = s.units.find((u) => u.id === fromUnitId);
      const topic = sourceUnit?.topics.find((t) => t.id === topicId);
      if (!topic) return s;
      return {
        ...s,
        units: s.units.map((u) => {
          if (u.id === fromUnitId) {
            return { ...u, topics: u.topics.filter((t) => t.id !== topicId) };
          }
          if (u.id === toUnitId) {
            return { ...u, topics: [...u.topics, topic] };
          }
          return u;
        }),
      };
    });
    setExpandedUnits((prev) => new Set([...prev, toUnitId]));
  };

  const mergeWithNextTopic = (subjectId: string, unitId: string, index: number) => {
    updateUnit(subjectId, unitId, (u) => {
      if (index >= u.topics.length - 1) return u;
      const copy = [...u.topics];
      const cur = copy[index];
      const next = copy[index + 1];
      copy[index] = {
        ...cur,
        title: `${cur.title} / ${next.title}`,
        originalDescription: [cur.originalDescription, next.originalDescription]
          .filter(Boolean)
          .join(' '),
        subtopics: [...cur.subtopics, ...next.subtopics],
        reviewRequired: false,
      };
      copy.splice(index + 1, 1);
      return { ...u, topics: copy };
    });
  };

  const confirmSplitTopic = () => {
    if (!splittingTopic) return;
    const parts = splittingTopic.draft
      .split(/[,\n;|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length < 2) {
      setSplittingTopic(null);
      return;
    }
    updateUnit(splittingTopic.subjectId, splittingTopic.unitId, (u) => {
      const idx = u.topics.findIndex((t) => t.id === splittingTopic.topicId);
      if (idx === -1) return u;
      const base = u.topics[idx];
      const replacements: ParsedTopic[] = parts.map((title, i) => ({
        id: i === 0 ? base.id : makeLocalId('topic'),
        title,
        originalDescription: i === 0 ? base.originalDescription : '',
        subtopics: i === 0 ? base.subtopics : [],
        sourcePage: base.sourcePage,
        reviewRequired: false,
      }));
      const copy = [...u.topics];
      copy.splice(idx, 1, ...replacements);
      return { ...u, topics: copy };
    });
    setSplittingTopic(null);
  };

  const addSubtopic = (subjectId: string, unitId: string, topicId: string, sourcePage?: number) => {
    const title = (newSubtopicDrafts[topicId] ?? '').trim();
    if (!title) return;
    const newItem: ParsedSubtopic = {
      id: makeLocalId('subtopic'),
      title,
      ...(sourcePage ? { sourcePage } : {}),
    };
    updateTopic(subjectId, unitId, topicId, (t) => ({
      ...t,
      subtopics: [...t.subtopics, newItem],
      reviewRequired: false,
    }));
    setNewSubtopicDrafts((prev) => ({ ...prev, [topicId]: '' }));
  };

  const visibleSubjects = subjects.filter((s) => matchesSearch(s));

  return (
    <div className="space-y-4 pb-24">
      {/* Top Extraction Summary Bar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-main)]">
              Extracted syllabus hierarchy
            </h2>
            {(university || degree || semester) && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {[university, degree, semester ? `Semester ${semester}` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Badge tone="primary">{stats.subjects} subject{stats.subjects === 1 ? '' : 's'}</Badge>
            <Badge tone="neutral">{stats.units} unit{stats.units === 1 ? '' : 's'}</Badge>
            <Badge tone="success">{stats.mainTopics} main topic{stats.mainTopics === 1 ? '' : 's'}</Badge>
            <Badge tone="neutral">{stats.subtopics} subtopic{stats.subtopics === 1 ? '' : 's'}</Badge>
            {stats.reviewCount > 0 && (
              <Badge tone="warning">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                {stats.reviewCount} review
              </Badge>
            )}
          </div>
        </div>

        {warnings.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800">
            <ul className="list-disc space-y-0.5 pl-4">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Toolbar */}
        <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--border-color)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects, units, topics…"
              aria-label="Search extracted syllabus"
              className="h-8 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] pl-8 pr-3 text-xs text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={expandAll} className="h-8 text-xs">
              <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              Expand All
            </Button>
            <Button variant="ghost" size="sm" onClick={collapseAll} className="h-8 text-xs">
              <ChevronsDownUp className="h-3.5 w-3.5" aria-hidden="true" />
              Collapse All
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAllSelected(stats.selectedCount < subjects.length)}
              className="h-8 text-xs"
            >
              {stats.selectedCount < subjects.length ? 'Select All' : 'Deselect All'}
            </Button>
            <Button variant="outline" size="sm" onClick={addSubject} className="h-8 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Subject
            </Button>
          </div>
        </div>
      </Card>

      {/* Collapsible Subject Cards */}
      {visibleSubjects.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No extracted subjects match “{searchQuery}”.
          </p>
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => setSearchQuery('')}>
            Clear search
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleSubjects.map((subject, sIdx) => {
            const isSubjExpanded = expandedSubjects.has(subject.id) || Boolean(normalizedQuery);
            const isEditingSubject = editingSubjectId === subject.id;
            const color = subjectColors[subject.id] ?? SUBJECT_COLORS[sIdx % SUBJECT_COLORS.length].value;
            const topicCount = subject.units.reduce((sum, u) => sum + u.topics.length, 0);
            const firstPage = subject.sourcePages[0];
            const visibleUnits = subject.units.filter((u) => matchesSearch(subject, u));

            return (
              <Card
                key={subject.id}
                className={cn(
                  'overflow-hidden transition-colors',
                  subject.selected ? 'border-[var(--border-color)]' : 'opacity-70 border-dashed',
                )}
              >
                {/* Subject Header */}
                <div className="flex items-start gap-3 bg-[var(--surface-subtle)]/35 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={subject.selected}
                    onChange={(e) =>
                      updateSubject(subject.id, (s) => ({ ...s, selected: e.target.checked }))
                    }
                    aria-label={`Select ${subject.name} for import`}
                    className="mt-1 h-4 w-4 shrink-0 rounded accent-[#6C5CE7] cursor-pointer"
                  />

                  <button
                    type="button"
                    onClick={() => toggleInSet(setExpandedSubjects, subject.id)}
                    aria-expanded={isSubjExpanded}
                    aria-label={isSubjExpanded ? `Collapse ${subject.name}` : `Expand ${subject.name}`}
                    className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    {isSubjExpanded ? (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={() => toggleInSet(setExpandedSubjects, subject.id)}
                        className="text-left text-sm font-semibold text-[var(--text-main)] hover:text-[#6C5CE7] cursor-pointer sm:text-base"
                      >
                        {subject.name}
                      </button>
                      {subject.code && (
                        <Badge tone="neutral" className="font-mono">
                          {subject.code}
                        </Badge>
                      )}
                      {subject.courseCategory && <Badge tone="neutral">{subject.courseCategory}</Badge>}
                      {typeof subject.credits === 'number' && (
                        <Badge tone="primary">{subject.credits} cr</Badge>
                      )}
                      {typeof subject.totalHours === 'number' && (
                        <Badge tone="neutral">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {subject.totalHours}h
                        </Badge>
                      )}
                      {subject.semester && <Badge tone="neutral">Sem {subject.semester}</Badge>}
                      {subject.reviewRequired && <Badge tone="warning">Review</Badge>}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                      <span>
                        {subject.units.length} unit{subject.units.length === 1 ? '' : 's'} ·{' '}
                        {topicCount} main topic{topicCount === 1 ? '' : 's'}
                      </span>
                      {subject.ltp && <span>L-T-P {subject.ltp}</span>}
                      {hasPdfPreview && firstPage && onJumpToPage && (
                        <button
                          type="button"
                          onClick={() => onJumpToPage(firstPage)}
                          className="inline-flex items-center gap-1 font-medium text-[#6C5CE7] hover:underline cursor-pointer"
                        >
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          Page {subject.sourcePages.join(', ')}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubjectId(isEditingSubject ? null : subject.id);
                        setExpandedSubjects((prev) => new Set([...prev, subject.id]));
                      }}
                      aria-label={`Edit ${subject.name} details`}
                      title="Edit subject details"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSubject(subject.id)}
                      aria-label={`Remove ${subject.name}`}
                      title="Remove subject"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Inline Subject Metadata Editor */}
                {isEditingSubject && (
                  <div className="border-t border-[var(--border-color)] bg-white p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          Subject name
                        </label>
                        <input
                          type="text"
                          value={subject.name}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({
                              ...s,
                              name: e.target.value,
                              reviewRequired: false,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          Code
                        </label>
                        <input
                          type="text"
                          value={subject.code}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({ ...s, code: e.target.value }))
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          Semester
                        </label>
                        <input
                          type="text"
                          value={subject.semester ?? ''}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({ ...s, semester: e.target.value }))
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          Credits
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={60}
                          step={0.5}
                          value={subject.credits ?? ''}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({
                              ...s,
                              credits: e.target.value ? Number(e.target.value) : undefined,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          Total hours
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={subject.totalHours ?? ''}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({
                              ...s,
                              totalHours: e.target.value ? Number(e.target.value) : undefined,
                            }))
                          }
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          L-T-P
                        </label>
                        <input
                          type="text"
                          value={subject.ltp ?? ''}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({ ...s, ltp: e.target.value }))
                          }
                          placeholder="e.g. 3-0-2"
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[var(--text-main)]">
                          Category
                        </label>
                        <input
                          type="text"
                          value={subject.courseCategory ?? ''}
                          onChange={(e) =>
                            updateSubject(subject.id, (s) => ({
                              ...s,
                              courseCategory: e.target.value,
                            }))
                          }
                          placeholder="e.g. DCC, AEC"
                          className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--text-main)]"
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-[var(--text-main)]">
                          Colour:
                        </span>
                        {SUBJECT_COLORS.map((swatch) => (
                          <button
                            key={swatch.value}
                            type="button"
                            aria-label={swatch.label}
                            aria-pressed={color === swatch.value}
                            onClick={() => onChangeColor(subject.id, swatch.value)}
                            className={cn(
                              'h-5 w-5 rounded-full border-2 transition-transform cursor-pointer',
                              color === swatch.value ? 'scale-110 border-slate-900' : 'border-transparent',
                            )}
                            style={{ backgroundColor: swatch.value }}
                          />
                        ))}
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => setEditingSubjectId(null)}>
                        Done
                      </Button>
                    </div>
                  </div>
                )}

                {/* Expanded Units inside Subject */}
                {isSubjExpanded && (
                  <div className="space-y-2.5 border-t border-[var(--border-color)] bg-white p-3.5 sm:p-4">
                    {subject.description && (
                      <p className="rounded-lg bg-[var(--surface-subtle)]/60 px-3 py-2 text-xs text-[var(--text-muted)]">
                        {subject.description}
                      </p>
                    )}

                    {visibleUnits.map((unit) => {
                      const isUnitExpanded = expandedUnits.has(unit.id) || Boolean(normalizedQuery);
                      const visibleTopics = unit.topics.filter((t) => matchesSearch(subject, unit, t));

                      return (
                        <div
                          key={unit.id}
                          className="overflow-hidden rounded-xl border border-[var(--border-color)]"
                        >
                          {/* Unit Accordion Header */}
                          <div className="flex flex-wrap items-center gap-2 bg-[var(--surface-bg)] px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => toggleInSet(setExpandedUnits, unit.id)}
                              aria-expanded={isUnitExpanded}
                              aria-label={
                                isUnitExpanded
                                  ? `Collapse unit ${unit.number}`
                                  : `Expand unit ${unit.number}`
                              }
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                            >
                              {isUnitExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>

                            <span className="font-mono text-[11px] font-semibold uppercase text-[#6C5CE7]">
                              Unit {unit.number}
                            </span>

                            <input
                              type="text"
                              value={unit.title}
                              onChange={(e) =>
                                updateUnit(subject.id, unit.id, (u) => ({
                                  ...u,
                                  title: e.target.value,
                                  reviewRequired: false,
                                }))
                              }
                              aria-label={`Unit ${unit.number} title`}
                              className="h-7 min-w-[140px] flex-1 rounded-md border border-transparent bg-transparent px-1.5 text-sm font-medium text-[var(--text-main)] hover:border-[var(--border-color)] focus:border-[#6C5CE7] focus:bg-white focus:outline-none"
                            />

                            <div className="flex flex-wrap items-center gap-1.5">
                              {typeof unit.hours === 'number' && (
                                <Badge tone="neutral">{unit.hours}h</Badge>
                              )}
                              <Badge tone="neutral">
                                {unit.topics.length} topic{unit.topics.length === 1 ? '' : 's'}
                              </Badge>
                              {unit.reviewRequired && <Badge tone="warning">Review</Badge>}
                              {hasPdfPreview && unit.sourcePage && onJumpToPage && (
                                <button
                                  type="button"
                                  onClick={() => onJumpToPage(unit.sourcePage!)}
                                  className="rounded px-1.5 py-0.5 text-[11px] font-medium text-[#6C5CE7] hover:bg-[#6C5CE7]/10 cursor-pointer"
                                  title={`Jump to page ${unit.sourcePage}`}
                                >
                                  p.{unit.sourcePage}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeUnit(subject.id, unit.id)}
                                aria-label={`Delete unit ${unit.number}`}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {/* Topics inside Unit (collapsed details by default) */}
                          {isUnitExpanded && (
                            <div className="divide-y divide-[var(--border-color)] border-t border-[var(--border-color)] bg-white">
                              {visibleTopics.length === 0 ? (
                                <p className="px-4 py-3 text-xs text-[var(--text-muted)]">
                                  No topics in this unit yet.
                                </p>
                              ) : (
                                visibleTopics.map((topic) => {
                                  const tIdx = unit.topics.findIndex((t) => t.id === topic.id);
                                  const isTopicExpanded = expandedTopics.has(topic.id);
                                  const isEditingTopic = editingTopicKey === topic.id;
                                  const isSplitting =
                                    splittingTopic?.subjectId === subject.id &&
                                    splittingTopic.unitId === unit.id &&
                                    splittingTopic.topicId === topic.id;

                                  return (
                                    <div key={topic.id} className="px-3 py-2.5 sm:px-4">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => toggleInSet(setExpandedTopics, topic.id)}
                                          aria-expanded={isTopicExpanded}
                                          aria-label={
                                            isTopicExpanded
                                              ? `Hide details for ${topic.title}`
                                              : `Show details for ${topic.title}`
                                          }
                                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                                        >
                                          {isTopicExpanded ? (
                                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                          ) : (
                                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                          )}
                                        </button>

                                        {isEditingTopic ? (
                                          <form
                                            onSubmit={(e) => {
                                              e.preventDefault();
                                              setEditingTopicKey(null);
                                            }}
                                            className="flex min-w-[160px] flex-1 items-center gap-1.5"
                                          >
                                            <input
                                              type="text"
                                              autoFocus
                                              value={topic.title}
                                              onChange={(e) =>
                                                updateTopic(subject.id, unit.id, topic.id, (t) => ({
                                                  ...t,
                                                  title: e.target.value,
                                                  reviewRequired: false,
                                                }))
                                              }
                                              className="h-7 flex-1 rounded-md border border-[#6C5CE7] bg-white px-2 text-sm text-[var(--text-main)] focus:outline-none"
                                            />
                                            <Button type="submit" size="sm" className="h-7 px-2 text-xs">
                                              Done
                                            </Button>
                                          </form>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => toggleInSet(setExpandedTopics, topic.id)}
                                            className="min-w-[140px] flex-1 text-left text-sm font-medium text-[var(--text-main)] hover:text-[#6C5CE7] cursor-pointer"
                                          >
                                            {topic.title}
                                          </button>
                                        )}

                                        <div className="flex flex-wrap items-center gap-1">
                                          {topic.subtopics.length > 0 && (
                                            <span className="rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                                              {topic.subtopics.length} sub
                                            </span>
                                          )}
                                          {topic.reviewRequired && (
                                            <Badge tone="warning">Review</Badge>
                                          )}

                                          {subject.units.length > 1 && (
                                            <select
                                              value={unit.id}
                                              onChange={(e) =>
                                                moveTopicToUnit(
                                                  subject.id,
                                                  unit.id,
                                                  topic.id,
                                                  e.target.value,
                                                )
                                              }
                                              aria-label={`Move ${topic.title} to unit`}
                                              title="Move to another unit"
                                              className="h-6 max-w-[92px] rounded-md border border-[var(--border-color)] bg-white px-1 text-[11px] text-[var(--text-muted)]"
                                            >
                                              {subject.units.map((opt) => (
                                                <option key={opt.id} value={opt.id}>
                                                  Unit {opt.number}
                                                </option>
                                              ))}
                                            </select>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => setEditingTopicKey(topic.id)}
                                            aria-label={`Rename ${topic.title}`}
                                            title="Rename topic"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
                                          >
                                            <Pencil className="h-3 w-3" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => moveTopic(subject.id, unit.id, tIdx, -1)}
                                            disabled={tIdx <= 0}
                                            aria-label="Move topic up"
                                            title="Move up"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer"
                                          >
                                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => moveTopic(subject.id, unit.id, tIdx, 1)}
                                            disabled={tIdx >= unit.topics.length - 1}
                                            aria-label="Move topic down"
                                            title="Move down"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer"
                                          >
                                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              mergeWithNextTopic(subject.id, unit.id, tIdx)
                                            }
                                            disabled={tIdx >= unit.topics.length - 1}
                                            aria-label="Merge with next topic"
                                            title="Merge with next topic"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer"
                                          >
                                            <GitMerge className="h-3 w-3" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setSplittingTopic(
                                                isSplitting
                                                  ? null
                                                  : {
                                                      subjectId: subject.id,
                                                      unitId: unit.id,
                                                      topicId: topic.id,
                                                      draft: topic.title,
                                                    },
                                              )
                                            }
                                            aria-label="Split topic"
                                            title="Split topic"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                                          >
                                            <Scissors className="h-3 w-3" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              removeTopic(subject.id, unit.id, topic.id)
                                            }
                                            aria-label={`Delete ${topic.title}`}
                                            title="Delete topic"
                                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                                          >
                                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Split topic inline drawer */}
                                      {isSplitting && splittingTopic && (
                                        <div className="mt-2 ml-8 flex flex-col gap-2 rounded-lg border border-[#6C5CE7]/30 bg-[#6C5CE7]/5 p-2.5 sm:flex-row sm:items-center">
                                          <input
                                            type="text"
                                            value={splittingTopic.draft}
                                            onChange={(e) =>
                                              setSplittingTopic({
                                                ...splittingTopic,
                                                draft: e.target.value,
                                              })
                                            }
                                            placeholder="Separate topics with , ; or |"
                                            className="h-8 flex-1 rounded-lg border border-[var(--border-color)] bg-white px-2.5 text-xs text-[var(--text-main)]"
                                          />
                                          <div className="flex items-center gap-1.5">
                                            <Button size="sm" onClick={confirmSplitTopic}>
                                              Split
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              onClick={() => setSplittingTopic(null)}
                                            >
                                              Cancel
                                            </Button>
                                          </div>
                                        </div>
                                      )}

                                      {/* Expanded Topic Description & Subtopics */}
                                      {isTopicExpanded && (
                                        <div className="mt-2.5 ml-8 space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/70 p-3">
                                          {topic.reviewReason && (
                                            <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
                                              <AlertTriangle
                                                className="h-3.5 w-3.5 shrink-0"
                                                aria-hidden="true"
                                              />
                                              {topic.reviewReason}
                                            </p>
                                          )}

                                          {topic.originalDescription && (
                                            <div>
                                              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                                                Original description
                                              </p>
                                              <p className="mt-1 text-xs leading-relaxed text-[var(--text-main)]">
                                                {topic.originalDescription}
                                              </p>
                                            </div>
                                          )}

                                          <div>
                                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                                              Subtopics ({topic.subtopics.length})
                                            </p>
                                            {topic.subtopics.length > 0 && (
                                              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                                                {topic.subtopics.map((st) => (
                                                  <li
                                                    key={st.id}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-white px-2 py-1 text-[11px] text-[var(--text-main)]"
                                                  >
                                                    <span>{st.title}</span>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        updateTopic(
                                                          subject.id,
                                                          unit.id,
                                                          topic.id,
                                                          (t) => ({
                                                            ...t,
                                                            subtopics: t.subtopics.filter(
                                                              (x) => x.id !== st.id,
                                                            ),
                                                          }),
                                                        )
                                                      }
                                                      aria-label={`Remove subtopic ${st.title}`}
                                                      className="text-[var(--text-muted)] hover:text-rose-600 cursor-pointer"
                                                    >
                                                      <X className="h-3 w-3" aria-hidden="true" />
                                                    </button>
                                                  </li>
                                                ))}
                                              </ul>
                                            )}

                                            <form
                                              onSubmit={(e) => {
                                                e.preventDefault();
                                                addSubtopic(
                                                  subject.id,
                                                  unit.id,
                                                  topic.id,
                                                  topic.sourcePage,
                                                );
                                              }}
                                              className="mt-2 flex gap-1.5"
                                            >
                                              <input
                                                type="text"
                                                value={newSubtopicDrafts[topic.id] ?? ''}
                                                onChange={(e) =>
                                                  setNewSubtopicDrafts((prev) => ({
                                                    ...prev,
                                                    [topic.id]: e.target.value,
                                                  }))
                                                }
                                                placeholder="Add a subtopic…"
                                                className="h-7 flex-1 rounded-md border border-[var(--border-color)] bg-white px-2 text-xs text-[var(--text-main)]"
                                              />
                                              <Button
                                                type="submit"
                                                size="sm"
                                                variant="secondary"
                                                className="h-7 px-2 text-xs"
                                              >
                                                Add
                                              </Button>
                                            </form>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}

                              <div className="px-3 py-2 sm:px-4">
                                <button
                                  type="button"
                                  onClick={() => addTopic(subject.id, unit.id)}
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#6C5CE7] hover:bg-[#6C5CE7]/8 cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  Add topic
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => addUnit(subject.id)}
                      className="text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add unit to {subject.name}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          {onReanalyze && (
            <Button variant="secondary" size="sm" onClick={onReanalyze} disabled={saving}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Re-analyze
            </Button>
          )}
        </div>

        <Button
          size="sm"
          onClick={onImportSelected}
          disabled={saving || stats.selectedCount === 0}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Import Selected Subjects ({stats.selectedCount})
        </Button>
      </div>
    </div>
  );
}

