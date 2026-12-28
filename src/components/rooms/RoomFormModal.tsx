import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SUBJECT_COLORS } from '@/types/subject';
import type { RoomSummary } from '@/types/room';
import { cn } from '@/utils/cn';

interface RoomFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialRoom?: RoomSummary | null;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    description: string;
    university: string;
    course: string;
    semester: string;
    subject: string;
    color: string;
  }) => Promise<void>;
}

export function RoomFormModal({ open, mode, initialRoom, onClose, onSubmit }: RoomFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [university, setUniversity] = useState('');
  const [course, setCourse] = useState('');
  const [semester, setSemester] = useState('');
  const [subject, setSubject] = useState('');
  const [color, setColor] = useState<string>(SUBJECT_COLORS[0].value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initialRoom?.name ?? '');
    setDescription(initialRoom?.description ?? '');
    setUniversity(initialRoom?.university ?? '');
    setCourse(initialRoom?.course ?? '');
    setSemester(initialRoom?.semester ?? '');
    setSubject(initialRoom?.subject ?? '');
    setColor(initialRoom?.color ?? SUBJECT_COLORS[0].value);
    setError(null);
  }, [open, initialRoom]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Room name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        university: university.trim(),
        course: course.trim(),
        semester: semester.trim(),
        subject: subject.trim(),
        color,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save study room.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div className="card-elevated relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4">
          <h2 id="room-modal-title" className="text-lg font-semibold text-[var(--text-main)]">
            {mode === 'create' ? 'Create Study Room' : 'Edit Room Details'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
          <div>
            <label htmlFor="room-name" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
              Room name *
            </label>
            <input
              id="room-name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. DAA Mid-Sem Prep Group"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          <div>
            <label htmlFor="room-desc" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
              Description
            </label>
            <textarea
              id="room-desc"
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Goals, schedule, or exam target"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] p-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="room-subject" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Subject
              </label>
              <input
                id="room-subject"
                type="text"
                maxLength={120}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Discrete Math"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="room-sem" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Semester
              </label>
              <input
                id="room-sem"
                type="text"
                maxLength={40}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="e.g. Semester 4"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="room-course" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                Course
              </label>
              <input
                id="room-course"
                type="text"
                maxLength={120}
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g. B.Tech CSE"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
            <div>
              <label htmlFor="room-univ" className="mb-1 block text-xs font-semibold text-[var(--text-main)]">
                University
              </label>
              <input
                id="room-univ"
                type="text"
                maxLength={120}
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="Optional"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)]"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--text-main)]">Colour</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((swatch) => (
                <button
                  key={swatch.value}
                  type="button"
                  aria-label={swatch.label}
                  aria-pressed={color.toLowerCase() === swatch.value.toLowerCase()}
                  onClick={() => setColor(swatch.value)}
                  className={cn(
                    'h-7 w-7 rounded-full border-2 transition-transform cursor-pointer',
                    color.toLowerCase() === swatch.value.toLowerCase()
                      ? 'scale-110 border-[var(--text-main)]'
                      : 'border-transparent',
                  )}
                  style={{ backgroundColor: swatch.value }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {mode === 'create' ? 'Create Room' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
