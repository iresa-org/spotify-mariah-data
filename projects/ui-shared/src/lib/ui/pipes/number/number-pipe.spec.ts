import { FormatCompactPipe, FormatSignedCompactPipe } from './number-pipe';

describe('number formatting pipes', () => {
  it('formats compact numbers', () => {
    expect(new FormatCompactPipe().transform(1234)).toBe('1.23K');
  });

  it('formats compact numbers with a sign', () => {
    expect(new FormatSignedCompactPipe().transform(-1234)).toBe('-1.23K');
  });
});
