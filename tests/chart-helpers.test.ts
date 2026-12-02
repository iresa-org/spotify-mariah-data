import { describe, expect, it } from 'vitest';
import {
  findGlobalChartDate,
  findNumber,
  findString,
  isRecord,
  normalizeCountryCode,
  number,
  text
} from '../scripts/charts/chart-helpers.ts';

describe('chart helpers', () => {
  it('recognizes records and normalizes strings and numbers', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord(null)).toBe(false);
    expect(text('  name  ')).toBe('name');
    expect(text('')).toBeUndefined();
    expect(findString({ a: '', b: 'Artist' }, ['a', 'b'])).toBe('Artist');
    expect(findNumber({ a: 'nope', b: '12' }, ['a', 'b'])).toBe(12);
    expect(number('12')).toBe(12);
    expect(number(Number.NaN)).toBeUndefined();
    expect(normalizeCountryCode('global')).toBe('global');
    expect(normalizeCountryCode('ca')).toBe('CA');
  });

  it('returns the newest valid date among global chart responses', () => {
    expect(findGlobalChartDate([
      { url: '/charts/us/daily', updatedDate: '2026-12-01' },
      { url: '/charts/GLOBAL/daily', updatedDate: '2026-2-3' },
      { url: '/charts/global/daily', updatedDate: '02/04/2026' },
      { url: '/charts/global/daily', updatedDate: '2026-02-03T08:00:00Z' },
      { url: '/charts/global/daily', updatedDate: 'invalid' },
      { url: '/charts/global/daily' }
    ], /^\/charts\/([^/]+)\//)).toBe('2026-02-04');
    expect(findGlobalChartDate([], /^\/charts\/([^/]+)\//)).toBeUndefined();
  });
});
