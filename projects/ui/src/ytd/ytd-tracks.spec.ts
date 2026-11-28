import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { YtdTracks } from './ytd-tracks';

describe('YtdTracks', () => {
  let fixture: ComponentFixture<YtdTracks>;
  let component: YtdTracks;

  beforeEach(async () => {
    const dailyDataApi = {
      loadTracks: () => of([]),
      getAll: () => [
        {
          uid: 'track-1',
          name: 'Mariah song',
          album: {
            uri: 'spotify:album:one',
            name: 'First album',
            coverArt: { sources: [{ url: 'cover.jpg' }] },
          },
        },
        {
          uid: 'track-2',
          name: 'Another song',
          album: { uri: 'spotify:album:one', name: 'First album' },
        },
      ],
    };
    const historicDataApi = {
      loadYtd: () => of({
        ytd: {
          tracks: { 'track-1': '100', 'track-2': '50', missing: '200' },
          albums: { 'spotify:album:one': '150', 'spotify:album:missing': '20' },
        },
        monthly: {
          '01': {
            tracks: { 'track-1': '20', 'track-2': '0' },
            albums: { 'spotify:album:one': '20' },
          },
        },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [YtdTracks],
      providers: [
        { provide: DailyDataApi, useValue: dailyDataApi },
        { provide: HistoricDataApi, useValue: historicDataApi },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(YtdTracks);
    component = fixture.componentInstance;
    component.ngOnInit();
  });

  it('builds ranked track and album totals from the API data', () => {
    expect(component.loading()).toBe(false);
    expect(component.topTracks().map((track) => track.uid)).toEqual(['track-1', 'track-2']);
    expect(component.albumTotals().map((album) => album.name)).toEqual(['First album', 'spotify:album:missing']);
  });

  it('switches to a month, excludes zero-stream tracks, and maps its label', () => {
    component.selectPeriod('01');

    expect(component.isYtdPeriod()).toBe(false);
    expect(component.periodLabel()).toBe('January');
    expect(component.topTracks().map((track) => [track.uid, track.ytdCount])).toEqual([['track-1', 20]]);
    expect(component.albumTotals()[0]?.ytdCount).toBe(20);
  });
});
