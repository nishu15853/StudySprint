import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  SUBJECT_COLORS,
  type AcademicSubject,
  type CreateSubjectPayload,
  type UpdateSubjectPayload,
} from '@/types/subject';
import { cn } from '@/utils/cn';

interface SubjectFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialSubject?: AcademicSubject | null;
  onClose: () => void;
  onSubmit: (payload: CreateSubjectPayload | UpdateSubjectPayload) => Promise<void>;
}

export function SubjectFormModal({
  open,
  mode,
  initialSubject,
  onClose,
  onSubmit,
}: SubjectFormModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [semester, setSemester] = useState('');
  const [color, setColor] = useState<string>(SUBJECT_COLORS[0].value);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initialSubject?.name ?? '');
    setCode(initialSubject?.code ?? '');
    setSemester(initialSubject?.semester ?? '');
    setColor(initialSubject?.color ?? SUBJECT_COLORS[0].value);
    setDescription(initialSubject?.description ?? '');
    setError(null);
  }, [open, initialSubject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Subject name is required.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        code: code.trim(),
        semester: semester.trim(),
        color,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save subject.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
    >
      <div
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="card-elevated relative z-10 w-full max-w-lg rounded-2xl p-6">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] pb-4">
          <h2 id="subject-modal-title" className="text-lg font-semibold text-[var(--text-main)]">
            {mode === 'create' ? 'New Subject' : 'Edit Subject'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="subj-name" className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]">
              Subject name *
            </label>
            <input
              id="subj-name"
              type="text"
              required
              maxLength={140}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Discrete Mathematics"
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="subj-code" className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]">
                Subject code
              </label>
              <input
                id="subj-code"
                type="text"
                maxLength={32}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. MA204"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
              />
            </div>

            <div>
              <label htmlFor="subj-semester" className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]">
                Semester
              </label>
              <input
                id="subj-semester"
                type="text"
                maxLength={40}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="e.g. Semester 4"
                className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--text-main)]">Colour</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((swatch) => {
                const selected = color.toLowerCase() === swatch.value.toLowerCase();
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    aria-label={swatch.label}
                    aria-pressed={selected}
                    onClick={() => setColor(swatch.value)}
                    className={cn(
                      'h-8 w-8 rounded-full border-2 transition-transform cursor-pointer',
                      selected
                        ? 'scale-110 border-[var(--text-main)]'
                        : 'border-transparent hover:scale-105',
                    )}
                    style={{ backgroundColor: swatch.value }}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="subj-desc" className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]">
              Description
            </label>
            <textarea
              id="subj-desc"
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional course overview or exam notes"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] p-3 text-sm text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {mode === 'create' ? 'Create Subject' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
