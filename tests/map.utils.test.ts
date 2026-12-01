import { describe, expect, it } from 'vitest';
import {
  convertMapToObject,
  convertNestedMapToObject,
  convertObjectToMap
} from '../scripts/utils/map.utils.ts';

describe('map utilities', () => {
  it('converts nested and flat maps into objects', () => {
    expect(convertNestedMapToObject(new Map([
      ['track', new Map([['2026-06-01', '10'], ['2026-06-02', '12']])]
    ]))).toEqual({ track: { '2026-06-01': '10', '2026-06-02': '12' } });
    expect(convertMapToObject(new Map([['a', 1], ['b', 2]]))).toEqual({ a: 1, b: 2 });
  });

  it('converts objects to maps and safely handles nullish input', () => {
    expect(convertObjectToMap({ a: 1 })).toEqual(new Map([['a', 1]]));
    expect(convertObjectToMap(null)).toEqual(new Map());
    expect(convertObjectToMap(undefined)).toEqual(new Map());
  });
});
