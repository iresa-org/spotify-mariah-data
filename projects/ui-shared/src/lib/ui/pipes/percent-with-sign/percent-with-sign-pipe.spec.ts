import { PercentWithSignPipe } from './percent-with-sign-pipe';

describe('PercentWithSignPipe', () => {
  const pipe = new PercentWithSignPipe('en-US');

  it('prefixes positive percentages with a plus sign', () => {
    expect(pipe.transform(0.25, '1.0-0')).toBe('+25%');
  });

  it('does not add a plus sign to zero or negative percentages', () => {
    expect(pipe.transform(0, '1.0-0')).toBe('0%');
    expect(pipe.transform(-0.25, '1.0-0')).toBe('-25%');
  });

  it('returns null for null or non-numeric input', () => {
    expect(pipe.transform(null)).toBeNull();
    expect(pipe.transform('not a number')).toBeNull();
  });
});
