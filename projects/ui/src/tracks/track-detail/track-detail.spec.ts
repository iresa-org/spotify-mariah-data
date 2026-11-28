import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { TrackDetail } from './track-detail';

describe('TrackDetail', () => {
  let component: TrackDetail;

  beforeEach(() => {
    const dailyDataApi = {
      getTrackByUid: (uid: string) => uid === 'track-1'
        ? { uid, name: 'Mariah song', album: { coverArt: { sources: [{ url: 'cover.jpg' }] } } }
        : null,
    };
    const historicDataApi = {
      loadAllTimeRecords: () => of({ tracks: { 'track-1': { change: '100', date: '2026-01-01' } } }),
      loadYtdRecords: () => of({ tracks: { 'track-1': { change: '20', date: '2026-01-01' } } }),
      loadYtd: () => of({ ytd: { tracks: { 'track-1': '200' } } }),
      loadHistorical: () => of({
        'track-1': { '2026-01-02': '200', '2026-01-01': '100' },
      }),
    };

    TestBed.configureTestingModule({
      imports: [TrackDetail],
      providers: [
        { provide: DailyDataApi, useValue: dailyDataApi },
        { provide: HistoricDataApi, useValue: historicDataApi },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'track-1' } } } },
      ],
    });
    component = TestBed.createComponent(TrackDetail).componentInstance;
    component.ngOnInit();
  });

  it('loads records and sorts daily history by date', () => {
    expect(component.track()?.name).toBe('Mariah song');
    expect(component.allTimeRecord()?.change).toBe('100');
    expect(component.ytdRecord()?.change).toBe('20');
    expect(component.ytdTotal()).toBe('200');
    expect(component.historicalSeries()).toEqual([
      { name: '2026-01-01', value: 100 },
      { name: '2026-01-02', value: 200 },
    ]);
    expect(component.loading()).toBe(false);
  });

  it('limits chart history to the selected window and formats display values', () => {
    component.setHistoryWindow(30);
    expect(component.historicalChart()[0]?.name).toBe('Daily Streams (30 Days)');
    expect(component.getAlbumArt(component.track()!)).toBe('cover.jpg');
    expect(component.xAxisTickFormat('2026-07-13')).toBe('07-13');
    expect(component.xAxisTickFormat('date')).toBe('date');
  });
});
