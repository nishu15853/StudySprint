import { type HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type BadgeTone = 'primary' | 'success' | 'warning' | 'neutral' | 'planned';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneClasses: Record<BadgeTone, string> = {
  primary:
    'bg-[#6C5CE7]/10 text-[#5B4BD6] border-[#6C5CE7]/20',
  success:
    'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
  warning:
    'bg-amber-500/10 text-amber-700 border-amber-500/25',
  neutral:
    'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border-color)]',
  planned:
    'bg-violet-500/10 text-violet-700 border-violet-500/20',
};

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
