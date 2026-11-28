import { GetTrackCategoryPipe } from './get-track-category-pipe';

describe('GetTrackCategoryPipe', () => {
  it('create an instance', () => {
    const pipe = new GetTrackCategoryPipe();
    expect(pipe).toBeTruthy();
  });

  it('returns category labels or an empty string when the value is unknown', () => {
    const pipe = new GetTrackCategoryPipe();

    expect(pipe.transform('T')).toBe('All');
    expect(pipe.transform('L')).toBe('Lead');
    expect(pipe.transform('S')).toBe('Solo');
    expect(pipe.transform('F')).toBe('Featured');
    expect(pipe.transform('V')).toBe('Videos');
    expect(pipe.transform('unknown')).toBe('');
  });
});
