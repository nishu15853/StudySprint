import { describe, expect, it } from 'vitest';
import { daysUntil, formatShortDate, relativeDateFromNow, toLocalDateKey } from '../../src/utils/date.js';

describe('Timezone-safe date utilities', () => {
  it('keeps date-only values on the exact same calendar date regardless of timezone', () => {
    expect(formatShortDate('2027-01-28')).toBe('28 Jan');
    expect(toLocalDateKey('2027-01-28')).toBe('2027-01-28');
    expect(daysUntil('2027-01-28', new Date(2027, 0, 28, 23, 59))).toBe(0);
    expect(daysUntil('2027-01-28', new Date(2027, 0, 27, 0, 1))).toBe(1);
    expect(daysUntil('2027-01-28', new Date(2027, 0, 29, 0, 1))).toBe(-1);
  });

  it('handles full ISO timestamps in local timezone without breaking date-only rules', () => {
    // 2027-01-28T23:30:00Z:
    // - UTC: 2027-01-28
    // - Asia/Kolkata (UTC+5:30): 2027-01-29 05:00
    // - America/Los_Angeles (UTC-8): 2027-01-28 15:30
    const ts = '2027-01-28T23:30:00.000Z';
    const d = new Date(ts);
    const expectedKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    expect(toLocalDateKey(ts)).toBe(expectedKey);
    expect(daysUntil(ts, d)).toBe(0);
  });

  it('produces exact calendar-day differences across DST spring-forward and fall-back transitions', () => {
    // US Spring Forward (2027-03-14 is a 23-hour day in America/Los_Angeles)
    expect(daysUntil('2027-03-15', new Date(2027, 2, 13, 12, 0))).toBe(2);
    expect(daysUntil('2027-03-14', new Date(2027, 2, 13, 23, 30))).toBe(1);
    expect(daysUntil('2027-03-15', new Date(2027, 2, 14, 0, 30))).toBe(1);

    // US Fall Back (2027-11-07 is a 25-hour day in America/Los_Angeles)
    expect(daysUntil('2027-11-08', new Date(2027, 10, 6, 12, 0))).toBe(2);
    expect(daysUntil('2027-11-07', new Date(2027, 10, 6, 23, 30))).toBe(1);
    expect(daysUntil('2027-11-08', new Date(2027, 10, 7, 0, 30))).toBe(1);
  });

  it('computes relativeDateFromNow safely without rolling invalid dates', () => {
    expect(relativeDateFromNow(0, new Date(2027, 2, 13, 23, 0))).toBe('2027-03-13');
    expect(relativeDateFromNow(2, new Date(2027, 2, 13, 23, 0))).toBe('2027-03-15');
    expect(relativeDateFromNow(2, new Date(2027, 10, 6, 23, 0))).toBe('2027-11-08');
    // Invalid date-only strings must not silently roll over
    expect(toLocalDateKey('2027-02-30')).toBe('');
    expect(toLocalDateKey('not-a-date')).toBe('');
  });
});
