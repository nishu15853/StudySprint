import { cn } from '@/utils/cn';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill="#6C5CE7" />
        <path
          d="M9.5 13C9.5 12.17 10.17 11.5 11 11.5H16C17.66 11.5 19 12.84 19 14.5V24.5C19 23.4 18.1 22.5 17 22.5H11C10.17 22.5 9.5 21.83 9.5 21V13Z"
          fill="#FFFFFF"
        />
        <path
          d="M26.5 13C26.5 12.17 25.83 11.5 25 11.5H20C18.34 11.5 17 12.84 17 14.5V24.5C17 23.4 17.9 22.5 19 22.5H25C25.83 22.5 26.5 21.83 26.5 21V13Z"
          fill="#FFFFFF"
          fillOpacity="0.72"
        />
        <circle cx="25.5" cy="10.5" r="3" fill="#10B981" stroke="#6C5CE7" strokeWidth="1.5" />
      </svg>
      {!compact && (
        <span className="font-[var(--font-display)] text-[17px] font-bold tracking-tight text-[var(--text-main)]">
          Study<span className="text-[#6C5CE7]">OS</span>
        </span>
      )}
    </span>
  );
}
