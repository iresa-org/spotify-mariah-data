import { describe, expect, it } from 'vitest';
import { getMonthlyListeners } from '../scripts/utils/monthly-listeners.utils.ts';

describe('monthly listener response helper', () => {
  it('returns the first finite numeric listener count', () => {
    expect(getMonthlyListeners([
      null,
      { data: { artistUnion: { stats: { monthlyListeners: '20' } } } },
      { data: { artistUnion: { stats: { monthlyListeners: 64360449 } } } },
      { data: { artistUnion: { stats: { monthlyListeners: 1 } } } }
    ])).toBe(64360449);
  });

  it('returns null when no response has a finite number', () => {
    expect(getMonthlyListeners([
      {},
      { data: { artistUnion: { stats: { monthlyListeners: Number.NaN } } } },
      { data: { artistUnion: { stats: { monthlyListeners: Number.POSITIVE_INFINITY } } } }
    ])).toBeNull();
    expect(getMonthlyListeners([])).toBeNull();
  });
});
