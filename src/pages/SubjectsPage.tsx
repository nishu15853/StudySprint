import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Database,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SubjectFormModal } from '@/components/subjects/SubjectFormModal';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useSubjects } from '@/hooks/useSubjects';
import type { AcademicSubject, CreateSubjectPayload, UpdateSubjectPayload } from '@/types/subject';

export function SubjectsPage() {
  const {
    subjects,
    loading,
    error,
    isDatabaseBacked,
    createSubject,
    updateSubject,
    deleteSubject,
  } = useSubjects();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicSubject | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const semesters = useMemo(() => {
    const set = new Set<string>();
    for (const subject of subjects) {
      if (subject.semester.trim()) set.add(subject.semester.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return subjects.filter((subject) => {
      if (semesterFilter !== 'all' && subject.semester.trim() !== semesterFilter) {
        return false;
      }
      if (!query) return true;
      return (
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        subject.description.toLowerCase().includes(query)
      );
    });
  }, [subjects, search, semesterFilter]);

  const handleOpenCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (subject: AcademicSubject) => {
    setEditing(subject);
    setModalOpen(true);
  };

  const handleSave = async (payload: CreateSubjectPayload | UpdateSubjectPayload) => {
    if (editing) {
      await updateSubject(editing.id, payload as UpdateSubjectPayload);
    } else {
      const created = await createSubject(payload as CreateSubjectPayload);
      navigate(`/subjects/${created.id}`);
    }
  };

  const handleDelete = async (subject: AcademicSubject) => {
    if (
      !window.confirm(
        `Delete "${subject.name}" and all ${subject.units.length} unit(s) / ${subject.totalTopics} topic(s)?`,
      )
    ) {
      return;
    }
    setActionError(null);
    try {
      await deleteSubject(subject.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete subject.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-main)]">Subjects</h1>
            <Badge tone={isDatabaseBacked ? 'success' : 'warning'}>
              <Database className="h-3 w-3" aria-hidden="true" />
              {isDatabaseBacked ? 'MongoDB synced' : 'Guest Mode · Local'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Manage courses, import digital syllabi, and track unit-by-unit completion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/subjects/import">
            <Button variant="primary" size="md">
              <FileUp className="h-4 w-4" aria-hidden="true" />
              Import Syllabus
            </Button>
          </Link>
          <Button variant="outline" size="md" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Subject
          </Button>
        </div>
      </div>

      {/* Filters */}
      {subjects.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subjects by name or code…"
              aria-label="Search subjects"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] pl-9 pr-3 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/70 focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          {semesters.length > 0 && (
            <select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              aria-label="Filter by semester"
              className="h-10 rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            >
              <option value="all">All semesters</option>
              {semesters.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError ?? error}</span>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
          Loading subjects…
        </div>
      ) : subjects.length === 0 ? (
        <Card className="p-8 text-center sm:p-12">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6C5CE7]/10 text-[#6C5CE7]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[var(--text-main)]">
            No subjects added yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-muted)]">
            Import a digital PDF syllabus or paste your syllabus text to automatically generate
            units and topics, or create a subject manually.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/subjects/import">
              <Button size="md">
                <FileUp className="h-4 w-4" aria-hidden="true" />
                Import Syllabus
              </Button>
            </Link>
            <Button variant="outline" size="md" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Manually
            </Button>
          </div>
        </Card>
      ) : filteredSubjects.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No subjects match your current search or semester filter.
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() => {
              setSearch('');
              setSemesterFilter('all');
            }}
          >
            Clear filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredSubjects.map((subject) => (
            <Card key={subject.id} className="flex flex-col p-5 transition-colors hover:border-[#6C5CE7]/35">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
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
                      <Badge tone="primary">{subject.credits} cr</Badge>
                    )}
                    {typeof subject.totalHours === 'number' && (
                      <Badge tone="neutral">{subject.totalHours}h</Badge>
                    )}
                  </div>
                  <h2 className="mt-2.5 text-base font-semibold leading-snug text-[var(--text-main)]">
                    <Link
                      to={`/subjects/${subject.id}`}
                      className="hover:text-[#6C5CE7] transition-colors"
                    >
                      {subject.name}
                    </Link>
                  </h2>
                  {subject.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                      {subject.description}
                    </p>
                  )}
                </div>

                <ProgressRing
                  value={subject.progressPercent}
                  size={56}
                  strokeWidth={5}
                  label={`${subject.name} progress ${subject.progressPercent}%`}
                />
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-muted)]">
                <span>
                  {subject.units.length} unit{subject.units.length === 1 ? '' : 's'} ·{' '}
                  {subject.completedTopics}/{subject.totalTopics} topics
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(subject)}
                    aria-label={`Edit ${subject.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(subject)}
                    aria-label={`Delete ${subject.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <Link
                    to={`/subjects/${subject.id}`}
                    aria-label={`Open ${subject.name}`}
                    className="ml-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-[#6C5CE7] hover:bg-[#6C5CE7]/10"
                  >
                    Open
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SubjectFormModal
        open={modalOpen}
        mode={editing ? 'edit' : 'create'}
        initialSubject={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
      />
    </div>
  );
}
