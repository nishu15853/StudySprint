import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Loader2, RefreshCw, SkipForward, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { BulkImportItemResult, ImportConflictResolution } from '@/types/subject';
import { cn } from '@/utils/cn';

interface ImportConflictModalProps {
  open: boolean;
  conflicts: BulkImportItemResult[];
  submitting: boolean;
  onClose: () => void;
  onConfirm: (resolutions: Record<string, { resolution: ImportConflictResolution; replaceSubjectId?: string }>) => void;
}

export function ImportConflictModal({
  open,
  conflicts,
  submitting,
  onClose,
  onConfirm,
}: ImportConflictModalProps) {
  const [choices, setChoices] = useState<Record<string, ImportConflictResolution>>(() => {
    const init: Record<string, ImportConflictResolution> = {};
    for (const c of conflicts) init[c.clientId] = 'skip';
    return init;
  });
  const [replaceConfirmed, setReplaceConfirmed] = useState<Record<string, boolean>>({});

  if (!open || conflicts.length === 0) return null;

  const setChoice = (clientId: string, resolution: ImportConflictResolution) => {
    setChoices((prev) => ({ ...prev, [clientId]: resolution }));
    if (resolution !== 'replace') {
      setReplaceConfirmed((prev) => ({ ...prev, [clientId]: false }));
    }
  };

  const hasUnconfirmedReplace = conflicts.some(
    (c) => (choices[c.clientId] ?? 'skip') === 'replace' && !replaceConfirmed[c.clientId],
  );

  const handleSubmit = () => {
    const out: Record<string, { resolution: ImportConflictResolution; replaceSubjectId?: string }> = {};
    for (const c of conflicts) {
      const resolution = choices[c.clientId] ?? 'skip';
      out[c.clientId] = {
        resolution,
        ...(resolution === 'replace' && c.existingSubject
          ? { replaceSubjectId: c.existingSubject.id }
          : {}),
      };
    }
    onConfirm(out);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="conflict-modal-title" className="text-base font-semibold text-[var(--text-main)]">
                Duplicate subject{conflicts.length === 1 ? '' : 's'} detected
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Choose how to handle each matching subject before importing. Nothing existing is
                overwritten without your explicit confirmation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close duplicate resolution dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {conflicts.map((conflict) => {
            const choice = choices[conflict.clientId] ?? 'skip';
            const existing = conflict.existingSubject;
            return (
              <div
                key={conflict.clientId}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)]/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-main)]">{conflict.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {conflict.code ? `${conflict.code} · ` : ''}
                      Matches existing “{existing?.name}”
                      {existing ? ` (${existing.completedTopics}/${existing.totalTopics} topics completed)` : ''}
                    </p>
                  </div>
                  <Badge tone="warning">Conflict</Badge>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'skip' as const,
                        label: 'Skip',
                        desc: 'Keep existing subject',
                        icon: SkipForward,
                      },
                      {
                        id: 'copy' as const,
                        label: 'Import as copy',
                        desc: 'Create separate record',
                        icon: Copy,
                      },
                      {
                        id: 'replace' as const,
                        label: 'Replace existing',
                        desc: 'Preserves completed topics',
                        icon: RefreshCw,
                      },
                    ] as const
                  ).map(({ id, label, desc, icon: Icon }) => {
                    const active = choice === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setChoice(conflict.clientId, id)}
                        className={cn(
                          'flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all cursor-pointer',
                          active
                            ? id === 'replace'
                              ? 'border-amber-500 bg-amber-500/10 text-amber-900'
                              : 'border-[#6C5CE7] bg-[#6C5CE7]/8 text-[#5B4BD6]'
                            : 'border-[var(--border-color)] bg-white text-[var(--text-main)] hover:bg-[var(--surface-subtle)]',
                        )}
                      >
                        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">{label}</p>
                          <p className="text-[11px] opacity-80">{desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {choice === 'replace' && (
                  <label className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(replaceConfirmed[conflict.clientId])}
                      onChange={(e) =>
                        setReplaceConfirmed((prev) => ({
                          ...prev,
                          [conflict.clientId]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-3.5 w-3.5 accent-amber-600"
                    />
                    <span>
                      I confirm replacing <strong>{existing?.name}</strong> with the new syllabus.
                      Previously completed topic statuses will be kept wherever topic titles match.
                    </span>
                  </label>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-color)] bg-[var(--surface-subtle)]/40 px-5 py-3.5">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || hasUnconfirmedReplace}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            Apply &amp; Import
          </Button>
        </div>
      </div>
    </div>
  );
}

