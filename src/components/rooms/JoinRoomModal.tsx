import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, KeyRound, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface JoinRoomModalProps {
  open: boolean;
  onClose: () => void;
  onJoin: (inviteCode: string) => Promise<void>;
}

export function JoinRoomModal({ open, onClose, onJoin }: JoinRoomModalProps) {
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCode('');
    setError(null);
  }, [open]);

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
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length < 4) {
      setError('Enter the invitation code shared by the room owner.');
      return;
    }
    setJoining(true);
    try {
      await onJoin(cleaned);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join room.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-room-title"
    >
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div className="card-elevated relative z-10 w-full max-w-md rounded-2xl p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#6C5CE7]" aria-hidden="true" />
            <h2 id="join-room-title" className="text-lg font-semibold text-[var(--text-main)]">
              Join Study Room
            </h2>
          </div>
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="invite-code-input" className="mb-1.5 block text-xs font-semibold text-[var(--text-main)]">
              Invitation code
            </label>
            <input
              id="invite-code-input"
              type="text"
              required
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. A7K9M2PX"
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] px-3.5 text-center font-mono text-base font-semibold uppercase tracking-widest text-[var(--text-main)] focus:border-[#6C5CE7] focus:outline-none focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Ask the room owner for the current invite code. Codes are invalidated whenever regenerated.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={joining}>
              Cancel
            </Button>
            <Button type="submit" disabled={joining}>
              {joining && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Join Room
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
