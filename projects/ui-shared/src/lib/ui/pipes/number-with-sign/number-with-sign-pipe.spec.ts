import { NumberWithSignPipe } from './number-with-sign-pipe';

describe('NumberWithSignPipe', () => {
  const pipe = new NumberWithSignPipe('en-US');

  it('prefixes positive numbers with a plus sign', () => {
    expect(pipe.transform(1234)).toBe('+1,234');
  });

  it('does not add a plus sign to zero or negative numbers', () => {
    expect(pipe.transform(0)).toBe('0');
    expect(pipe.transform(-1234)).toBe('-1,234');
  });

  it('returns null for null input', () => {
    expect(pipe.transform(null)).toBeNull();
  });
});
