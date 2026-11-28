import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { DailyDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Albums } from './albums';

describe('Albums', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Albums>>;
  let component: Albums;
  let scrollContainer: HTMLDivElement | undefined;

  beforeEach(() => {
    const records = [
      {
        albumDetails: { name: 'Lower', uri: 'album:lower', tracks: [] },
        dailyChanges: { count: 20, change: '2', percentChange: 0.1 },
      },
      {
        albumDetails: { name: 'A very long album name for labels', uri: 'album:higher', tracks: [] },
        dailyChanges: { count: 50, change: '10', percentChange: 0.2 },
      },
    ];

    TestBed.configureTestingModule({
      imports: [Albums],
      providers: [
        provideNoopAnimations(),
        { provide: DailyDataApi, useValue: { getAlbums: () => records } },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } },
      ],
    });
    fixture = TestBed.createComponent(Albums);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    scrollContainer?.remove();
  });

  it('sorts albums by daily change and builds compact chart labels', () => {
    expect(component.albums().map((album) => album.albumDetails.name)).toEqual([
      'A very long album name for labels',
      'Lower',
    ]);
    expect(component.chartData()).toEqual([
      { name: 'A very long album …', value: 10 },
      { name: 'Lower', value: 2 },
    ]);
  });

  it('formats zero chart labels as empty', () => {
    expect(component.dataLabelFormat(0)).toBe('');
    expect(component.verticalBarPadding()).toBe(8);
  });

  it('adjusts bar spacing at each chart size threshold', () => {
    component.albums.set(Array.from({ length: 7 }, (_, index) => ({
      albumDetails: { name: `Album ${index}`, uri: `album:${index}`, tracks: [] },
      dailyChanges: { count: 0, change: 1, percentChange: 0 },
    })));
    expect(component.verticalBarPadding()).toBe(12);

    component.albums.set(Array.from({ length: 10 }, (_, index) => ({
      albumDetails: { name: `Album ${index}`, uri: `album:${index}`, tracks: [] },
      dailyChanges: { count: 0, change: 1, percentChange: 0 },
    })));
    expect(component.verticalBarPadding()).toBe(18);

    component.albums.set(Array.from({ length: 15 }, (_, index) => ({
      albumDetails: { name: `Album ${index}`, uri: `album:${index}`, tracks: [] },
      dailyChanges: { count: 0, change: 1, percentChange: 0 },
    })));
    expect(component.chartData()).toHaveLength(15);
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
