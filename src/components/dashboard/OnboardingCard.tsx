import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Circle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export interface OnboardingStep {
  id: string;
  label: string;
  description: string;
  to: string;
  completed: boolean;
}

interface OnboardingCardProps {
  userId: string;
  steps: OnboardingStep[];
}

export function getOnboardingStorageKey(userId: string): string {
  return `studyos.onboarding.v1.user_${userId}`;
}

export function OnboardingCard({ userId, steps }: OnboardingCardProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(getOnboardingStorageKey(userId)) === 'dismissed';
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);

  const completedCount = steps.filter((s) => s.completed).length;
  const allDone = completedCount === steps.length;

  if (dismissed || allDone) return null;

  const pct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(getOnboardingStorageKey(userId), 'dismissed');
    } catch {
      // Ignore storage errors
    }
    setDismissed(true);
  };

  return (
    <Card className="overflow-hidden rounded-[20px] border-[#6C5CE7]/25">
      <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-sm font-semibold text-[var(--text-main)]">
              Complete your workspace setup
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              {completedCount} of {steps.length} steps completed
            </span>
          </div>
          <div className="mt-2 flex max-w-sm items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full rounded-full bg-[#6C5CE7] transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold tabular-nums text-[#6C5CE7]">{pct}%</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="h-8 text-xs"
          >
            {expanded ? 'Hide Checklist' : 'Continue Setup'}
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss setup banner"
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Dismiss
          </button>
        </div>
      </div>

      {expanded && (
        <ul className="grid grid-cols-1 gap-2 border-t border-[var(--border-color)] bg-[var(--surface-bg)]/50 p-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((step) => (
            <li key={step.id}>
              <Link
                to={step.to}
                className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-card)] p-3 transition-colors hover:border-[#6C5CE7]/40"
              >
                <div className="flex items-center justify-between gap-2">
                  {step.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                  {!step.completed && (
                    <ArrowRight
                      className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[#6C5CE7]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="mt-2">
                  <p
                    className={
                      step.completed
                        ? 'text-xs font-semibold text-[var(--text-muted)] line-through'
                        : 'text-xs font-semibold text-[var(--text-main)]'
                    }
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{step.description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
