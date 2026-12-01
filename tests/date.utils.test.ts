import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  extractDateFromPath,
  formatDate,
  getTomorrowDate,
  getYesterdayDate,
  parseLocalDate
} from '../scripts/utils/date.utils.ts';

afterEach(() => {
  vi.useRealTimers();
});

describe('date utilities', () => {
  it('extracts dates from paths and uses the current date when none is present', () => {
    expect(extractDateFromPath('daily/2026-06-09.json')).toBe('2026-06-09');
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 9));
    expect(extractDateFromPath('daily/latest.json')).toBe(new Date(2026, 5, 9).toDateString());
  });

  it('parses valid local dates and rejects malformed or impossible dates', () => {
    expect(parseLocalDate('2026-06-09')).toEqual(new Date(2026, 5, 9));
    expect(parseLocalDate('2026-02-31')).toBeNull();
    expect(parseLocalDate('2026-13-01')).toBeNull();
    expect(parseLocalDate('2026-6-09')).toBeNull();
    expect(parseLocalDate('not-a-date')).toBeNull();
  });

  it('formats dates and advances through month and year boundaries without mutating input', () => {
    const date = new Date(2026, 11, 31);
    const tomorrow = getTomorrowDate(date);
    expect(formatDate(tomorrow)).toBe('2027-01-01');
    expect(formatDate(date)).toBe('2026-12-31');
    expect(formatDate(getTomorrowDate(null))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('returns yesterday relative to the current date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1));
    expect(formatDate(getYesterdayDate())).toBe('2025-12-31');
  });
});
