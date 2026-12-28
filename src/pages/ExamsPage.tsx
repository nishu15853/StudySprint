import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  Clock,
  Database,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { useSubjects } from '@/hooks/useSubjects';
import { productivityService } from '@/services/productivityService';
import { EXAM_TYPE_LABELS, type ExamType, type Examination } from '@/types/productivity';

const EXAM_TYPES = Object.keys(EXAM_TYPE_LABELS) as ExamType[];

export function ExamsPage() {
  const { status } = useAuth();
  const { subjects } = useSubjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = status === 'authenticated';

  const [exams, setExams] = useState<Examination[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  // Create / Edit state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Examination | null>(null);
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState<ExamType>('mid_semester');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:30');
  const [durationMinutes, setDurationMinutes] = useState('120');
  const [venue, setVenue] = useState('');
  const [maxMarks, setMaxMarks] = useState('');
  const [instructions, setInstructions] = useState('');
  const [unitIds, setUnitIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const selectedSubject = subjects.find((s) => s.id === subjectId);

  const loadExams = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      setExams(await productivityService.listExams());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load examinations.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setName('');
      setSubjectId('');
      setType('mid_semester');
      setDate('');
      setStartTime('09:30');
      setDurationMinutes('120');
      setVenue('');
      setMaxMarks('');
      setInstructions('');
      setUnitIds([]);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSubjectId('');
    setType('mid_semester');
    setDate('');
    setStartTime('09:30');
    setDurationMinutes('120');
    setVenue('');
    setMaxMarks('');
    setInstructions('');
    setUnitIds([]);
    setFormOpen(true);
  };

  const openEdit = (exam: Examination) => {
    setEditing(exam);
    setName(exam.name);
    setSubjectId(exam.subjectId ?? '');
    setType(exam.type);
    setDate(exam.date);
    setStartTime(exam.startTime);
    setDurationMinutes(String(exam.durationMinutes));
    setVenue(exam.venue);
    setMaxMarks(exam.maxMarks !== null ? String(exam.maxMarks) : '');
    setInstructions(exam.instructions);
    setUnitIds(exam.unitIds);
    setFormOpen(true);
  };

  const toggleUnit = (uid: string) => {
    setUnitIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    );
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !date) {
      setError('Examination name and date are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        subjectId: subjectId || null,
        type,
        date,
        startTime,
        durationMinutes: Number(durationMinutes) || 120,
        venue: venue.trim(),
        maxMarks: maxMarks.trim() ? Number(maxMarks) : null,
        instructions: instructions.trim(),
        unitIds,
      };
      if (editing) await productivityService.updateExam(editing.id, payload);
      else await productivityService.createExam(payload);
      setFormOpen(false);
      await loadExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save examination.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--text-main)]">Examinations</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
          Sign in to schedule examinations and calculate real preparation progress from your
          selected syllabus units.
        </p>
        <Link to="/login" className="mt-5 inline-flex">
          <Button>Sign in</Button>
        </Link>
      </Card>
    );
  }

  const upcoming = exams.filter((e) => !e.isPast);
  const past = exams.filter((e) => e.isPast);
  const shown = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--text-main)]">Examinations</h1>
            <Badge tone="success">
              <Database className="h-3 w-3" aria-hidden="true" />
              MongoDB synced
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Countdown timers and preparation percentages calculated directly from completed topics
            in the selected syllabus units.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Examination
        </Button>
      </div>

      <div className="inline-flex rounded-xl bg-[var(--surface-subtle)] p-1">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
            tab === 'upcoming' ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)]'
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('past')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
            tab === 'past' ? 'bg-[var(--surface-card)] text-[var(--text-main)] shadow-xs' : 'text-[var(--text-muted)]'
          }`}
        >
          Past ({past.length})
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {formOpen && (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-[var(--text-main)]">
            {editing ? 'Edit Examination' : 'New Examination'}
          </h2>
          <form onSubmit={handleSave} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ex-name" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Examination name *
              </label>
              <input
                id="ex-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. DAA Mid-Semester"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="ex-type" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Type
              </label>
              <select
                id="ex-type"
                value={type}
                onChange={(e) => setType(e.target.value as ExamType)}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {EXAM_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ex-subj" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Subject
              </label>
              <select
                id="ex-subj"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setUnitIds([]);
                }}
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              >
                <option value="">No linked subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="ex-date" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Date *
                </label>
                <input
                  id="ex-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-2 text-sm text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="ex-time" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Start time
                </label>
                <input
                  id="ex-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-2 text-sm text-[var(--text-main)]"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label htmlFor="ex-dur" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Duration (min)
                </label>
                <input
                  id="ex-dur"
                  type="number"
                  min={5}
                  max={720}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="ex-venue" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Venue
                </label>
                <input
                  id="ex-venue"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Hall B / 204"
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="ex-marks" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                  Max marks
                </label>
                <input
                  id="ex-marks"
                  type="number"
                  min={0}
                  max={1000}
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                  placeholder="Optional"
                  className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
                />
              </div>
            </div>

            {selectedSubject && selectedSubject.units.length > 0 && (
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]">
                  Syllabus units included (leave empty to count all units)
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedSubject.units.map((unit) => {
                    const checked = unitIds.includes(unit.id);
                    return (
                      <label
                        key={unit.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-bg)] px-2.5 py-1.5 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleUnit(unit.id)}
                          className="accent-[#6C5CE7]"
                        />
                        Unit {unit.number}: {unit.title}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Additional instructions (optional)"
                aria-label="Additional instructions"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] p-3 text-sm text-[var(--text-main)]"
              />
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {editing ? 'Save Changes' : 'Add Examination'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
          Loading examinations…
        </div>
      ) : shown.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
          {tab === 'upcoming'
            ? 'No upcoming examinations scheduled. Click Add Examination to plan one.'
            : 'No past examinations recorded.'}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((exam) => (
            <Card key={exam.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: exam.subjectColor }}
                      aria-hidden="true"
                    />
                    <Badge tone="primary">{EXAM_TYPE_LABELS[exam.type]}</Badge>
                    {exam.isToday ? (
                      <Badge tone="warning">Scheduled for Today</Badge>
                    ) : exam.isPast ? (
                      <Badge tone="neutral">Completed</Badge>
                    ) : (
                      <Badge tone={exam.daysRemaining <= 7 ? 'warning' : 'success'}>
                        {exam.daysRemaining} day{exam.daysRemaining === 1 ? '' : 's'} left
                      </Badge>
                    )}
                  </div>
                  <h2 className="mt-2.5 text-lg font-semibold text-[var(--text-main)]">{exam.name}</h2>
                  {exam.subjectName && (
                    <p className="text-xs font-medium text-[#6C5CE7]">{exam.subjectName}</p>
                  )}
                </div>

                <ProgressRing
                  value={exam.preparationPercent}
                  size={64}
                  strokeWidth={6}
                  label={`Preparation ${exam.preparationPercent}%`}
                />
              </div>

              {exam.isToday && (
                <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800">
                  This examination is scheduled for today at {exam.startTime}. Good luck!
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  {exam.date} · {exam.startTime}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {exam.durationMinutes} min
                </span>
                {exam.venue && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {exam.venue}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Syllabus prep: {exam.completedSelectedTopics}/{exam.totalSelectedTopics} topics
                completed
                {exam.maxMarks !== null ? ` · Max marks: ${exam.maxMarks}` : ''}
              </p>

              <div className="mt-3 flex justify-end gap-1 border-t border-[var(--border-color)] pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(exam)}
                  aria-label={`Edit ${exam.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Delete examination "${exam.name}"?`)) return;
                    setError(null);
                    try {
                      await productivityService.deleteExam(exam.id);
                      await loadExams();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Could not delete examination.');
                    }
                  }}
                  aria-label={`Delete ${exam.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
