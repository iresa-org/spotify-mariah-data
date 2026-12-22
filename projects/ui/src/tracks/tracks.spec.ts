import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { Tracks } from './tracks';

describe('Tracks', () => {
  let component: Tracks;
  let fixture: ComponentFixture<Tracks>;

  beforeEach(async () => {
    const dailyDataApiStub = {
      getAll: () => [
        { uid: 'track-1', name: 'Zebra', playcount: 100, change: 10, percent: 0, artists: [] },
        { uid: 'track-2', name: 'Apple', playcount: 200, change: 20, percent: 0.5, artists: [] },
      ],
      getLead: () => [],
      getSolo: () => [],
      getFeatured: () => [],
      getHoliday: () => [],
      getVideos: () => [],
      getTrackByUid: () => null,
      getLastUpdated: () => '2026-08-07',
    };

    const historicDataApiStub = {
      loadAllTimeRecords: () => of({ tracks: { 'track-1': { date: '2026-08-07', change: '10' } } }),
      loadYtdRecords: () => of({ tracks: { 'track-1': { date: '2026-08-07', change: '10' } } }),
      loadYtd: () => of({ ytd: { tracks: {}, albums: {} }, monthly: {} }),
      loadHistorical: () => of({}),
    };

    await TestBed.configureTestingModule({
      imports: [Tracks],
      providers: [
        { provide: DailyDataApi, useValue: dailyDataApiStub },
        { provide: HistoricDataApi, useValue: historicDataApiStub },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } },
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tracks);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('filters tracks by holiday category', () => {
    const holidayTrack = {
      uid: 'holiday-track',
      name: 'Holiday song',
      playcount: 50,
      change: 5,
      percent: 0.1,
      artists: [],
    };
    vi.spyOn(TestBed.inject(DailyDataApi), 'getHoliday').mockReturnValue([holidayTrack]);

    component.activeFilter.set('H');

    expect(component.filterTabs.find(tab => tab.value === 'H')?.label).toBe('Holiday');
    expect(component.list()).toEqual([holidayTrack]);
  });

  it('normalizes category query parameter values', () => {
    expect(component.normalizeCategory('L')).toBe('L');
    expect(component.normalizeCategory('holiday')).toBe('H');
    expect(component.normalizeCategory('featured streams')).toBe('F');
    expect(component.normalizeCategory('videos')).toBe('V');
    expect(component.normalizeCategory('unknown')).toBeNull();
  });

  it('should recognize all-time and year records for the latest update day', () => {
    expect(component.hasRecord('track-1', 'allTime')).toBe(true);
    expect(component.hasRecord('track-1', 'ytd')).toBe(true);
  });

  it('rejects records that are missing, undated, or not current', () => {
    component.allTimeRecordMap.set(null);
    expect(component.hasRecord('track-1')).toBe(false);

    component.allTimeRecordMap.set({});
    expect(component.hasRecord('missing')).toBe(false);

    component.allTimeRecordMap.set({ 'track-1': { date: '', change: '0' } });
    expect(component.hasRecord('track-1')).toBe(false);

    component.allTimeRecordMap.set({ 'track-1': { date: '2025-01-01', change: '0' } });
    expect(component.hasRecord('track-1')).toBe(false);
  });

  it('toggles a desktop column between ascending and descending sorting', () => {
    component.sortBy('name');
    expect(component.list().map(track => track.uid)).toEqual(['track-2', 'track-1']);
    expect(component.getAriaSort('name')).toBe('ascending');

    component.sortBy('name');
    expect(component.list().map(track => track.uid)).toEqual(['track-1', 'track-2']);
    expect(component.getAriaSort('name')).toBe('descending');
  });

  it('filters by track or album name and sorts numeric columns', () => {
    component.searchQuery.set('apple');
    expect(component.list().map(track => track.uid)).toEqual(['track-2']);

    component.searchQuery.set('missing');
    expect(component.list()).toEqual([]);

    component.searchQuery.set('');
    vi.spyOn(TestBed.inject(DailyDataApi), 'getAll').mockReturnValue([
      { uid: 'track-1', name: 'Zebra', playcount: 100, change: 10, percent: 0, artists: [], album: { name: 'Featured album' } },
      { uid: 'track-2', name: 'Apple', playcount: 200, change: 20, percent: 0.5, artists: [] },
    ]);
    component.searchQuery.set('featured');
    expect(component.list().map(track => track.uid)).toEqual(['track-1']);

    component.searchQuery.set('');
    component.sortBy('playcount');
    expect(component.list().map(track => track.uid)).toEqual(['track-2', 'track-1']);
    expect(component.getAriaSort('change')).toBe('none');
  });

  it('handles absent album art and invalid or current anniversary dates', () => {
    const track = component.list()[0];
    if (!track) {
      throw new Error('Expected a track in the test fixture');
    }

    expect(component.getAlbumArt(track)).toBe('');
    expect(component.isAnniversary(track)).toBe(false);
    expect(component.isAnniversary({ ...track, firstPublishedAt: 'invalid' })).toBe(false);

    const today = new Date();
    const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}T12:00:00`;
    expect(component.isAnniversary({ ...track, firstPublishedAt: localDate })).toBe(true);
  });

  it('scrolls the split view to the top when selecting a desktop track', () => {
    const masterDetail = fixture.nativeElement.querySelector('lib-master-detail') as HTMLElement;
    const scrollIntoView = vi.fn();
    masterDetail.scrollIntoView = scrollIntoView;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });

    try {
      const track = component.list()[0];
      if (!track) {
        throw new Error('Expected a track in the test fixture');
      }

      component.onTrackSelected(track);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('uses compact stream counts in the master pane when a track is selected', () => {
    const track = component.list()[0];
    if (!track) {
      throw new Error('Expected a track in the test fixture');
    }

    track.playcount = 1_234_567;
    track.change = 1_234;
    component.selectedTrack.set(track);
    fixture.detectChanges();

    const rows = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLTableRowElement[];
    const row = rows.find(item =>
      item.querySelector('.track-name')?.textContent?.trim() === track.name
    );
    expect(row?.querySelector('[data-label="Total"] .metric__value')?.textContent?.trim()).toBe('1.23M');
    expect(row?.querySelector('[data-label="Daily"] .metric__value')?.textContent?.trim()).toBe('1.23K');
  });
});
