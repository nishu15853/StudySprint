const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseDateOnlyParts(value: string): { year: number; month: number; day: number } | null {
  const match = DATE_ONLY_REGEX.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function toUtcEpochDay(year: number, monthIndex: number, day: number): number {
  return Date.UTC(year, monthIndex, day) / MS_PER_DAY;
}

export function formatDisplayDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats a date-only string (YYYY-MM-DD) as that exact calendar date regardless of timezone,
 * or formats a full ISO timestamp in the user's local timezone.
 */
export function formatShortDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  if (DATE_ONLY_REGEX.test(trimmed)) {
    const parts = parseDateOnlyParts(trimmed);
    if (!parts) return isoDate;
    const utcDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    return utcDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Computes exact calendar-day difference between target date and `now` without DST drift.
 * Date-only values (YYYY-MM-DD) keep the same calendar date in every timezone.
 */
export function daysUntil(isoDate: string, now: Date = new Date()): number {
  const todayDay = toUtcEpochDay(now.getFullYear(), now.getMonth(), now.getDate());
  const trimmed = isoDate.trim();

  if (DATE_ONLY_REGEX.test(trimmed)) {
    const parts = parseDateOnlyParts(trimmed);
    if (!parts) return 0;
    const targetDay = toUtcEpochDay(parts.year, parts.month - 1, parts.day);
    return Math.round(targetDay - todayDay);
  }

  const target = new Date(trimmed);
  if (Number.isNaN(target.getTime())) return 0;
  const targetDay = toUtcEpochDay(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round(targetDay - todayDay);
}

export function relativeDateFromNow(daysOffset: number, now: Date = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatRelativeTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  return formatShortDate(isoTimestamp);
}

/**
 * Returns local calendar date key in YYYY-MM-DD format without UTC shift.
 * Date-only strings (YYYY-MM-DD) are returned unchanged.
 */
export function toLocalDateKey(input: Date | string): string {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return parseDateOnlyParts(trimmed) ? trimmed : '';
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return '';
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }
  if (Number.isNaN(input.getTime())) return '';
  return `${input.getFullYear()}-${String(input.getMonth() + 1).padStart(2, '0')}-${String(input.getDate()).padStart(2, '0')}`;
}

export function formatMinutesCompact(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
