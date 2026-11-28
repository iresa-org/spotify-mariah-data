import { TestBed } from '@angular/core/testing';
import { WINDOW } from './window-injection-token';

describe('WINDOW', () => {
  it('provides the current browser window by default', () => {
    expect(TestBed.inject(WINDOW)).toBe(window);
  });
});
