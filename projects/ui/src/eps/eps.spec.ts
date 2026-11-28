import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { DailyDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Eps } from './eps';

describe('Eps', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Eps>>;
  let component: Eps;
  let scrollContainer: HTMLDivElement | undefined;

  beforeEach(() => {
    const records = [
      {
        albumDetails: { name: 'Lower EP', uri: 'ep:lower', tracks: [] },
        dailyChanges: { count: 20, change: '2', percentChange: 0.1 },
      },
      {
        albumDetails: { name: 'Higher EP', uri: 'ep:higher', tracks: [] },
        dailyChanges: { count: 50, change: '10', percentChange: 0.2 },
      },
    ];
    TestBed.configureTestingModule({
      imports: [Eps],
      providers: [
        provideNoopAnimations(),
        { provide: DailyDataApi, useValue: { getEps: () => records } },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } },
      ],
    });
    fixture = TestBed.createComponent(Eps);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    scrollContainer?.remove();
  });

  it('sorts EPs by daily change and generates chart values', () => {
    expect(component.eps().map((ep) => ep.albumDetails.name)).toEqual(['Higher EP', 'Lower EP']);
    expect(component.chartData()).toEqual([
      { name: 'Higher EP', value: 10 },
      { name: 'Lower EP', value: 2 },
    ]);
    expect(component.dataLabelFormat(0)).toBe('');
  });

  it('adjusts bar spacing at each chart size threshold', () => {
    expect(component.verticalBarPadding()).toBe(8);
    component.eps.set(Array.from({ length: 7 }, (_, index) => ({
      albumDetails: { name: `EP ${index}`, uri: `ep:${index}`, tracks: [] },
      dailyChanges: { count: 0, change: 1, percentChange: 0 },
    })));
    expect(component.verticalBarPadding()).toBe(12);
    component.eps.set(Array.from({ length: 10 }, (_, index) => ({
      albumDetails: { name: `EP ${index}`, uri: `ep:${index}`, tracks: [] },
      dailyChanges: { count: 0, change: 1, percentChange: 0 },
    })));
    expect(component.verticalBarPadding()).toBe(18);
    component.eps.set(Array.from({ length: 14 }, (_, index) => ({
      albumDetails: { name: `EP ${index}`, uri: `ep:${index}`, tracks: [] },
      dailyChanges: { count: 0, change: 1, percentChange: 0 },
    })));
    expect(component.verticalBarPadding()).toBe(24);
  });

  it('scrolls the window to the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

    component.scrollToTop();

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('updates scroll visibility and scrolls the nearest overflowing container', () => {
    scrollContainer = document.createElement('div');
    scrollContainer.style.overflowY = 'auto';
    Object.defineProperty(scrollContainer, 'scrollHeight', { value: 1000 });
    Object.defineProperty(scrollContainer, 'clientHeight', { value: 100 });
    scrollContainer.scrollTo = vi.fn();
    scrollContainer.append(fixture.nativeElement);
    document.body.append(scrollContainer);
    fixture.detectChanges();

    expect(component.showScrollToTop()).toBe(false);
    scrollContainer.scrollTop = 281;
    window.dispatchEvent(new Event('scroll'));
    expect(component.showScrollToTop()).toBe(true);

    scrollContainer.scrollTop = 280;
    window.dispatchEvent(new Event('scroll'));
    expect(component.showScrollToTop()).toBe(false);

    component.scrollToTop();
    expect(scrollContainer.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});
