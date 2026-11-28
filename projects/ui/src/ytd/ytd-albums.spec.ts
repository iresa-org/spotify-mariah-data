import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';
import { of } from 'rxjs';
import { YtdAlbums } from './ytd-albums';

describe('YtdAlbums', () => {
  it('builds month options and updates album totals when a period is selected', () => {
    TestBed.configureTestingModule({
      imports: [YtdAlbums],
      providers: [
        {
          provide: DailyDataApi,
          useValue: {
            loadTracks: () => of([]),
            getAll: () => [{ album: { uri: 'album:one', name: 'First album' } }],
          },
        },
        {
          provide: HistoricDataApi,
          useValue: {
            loadYtd: () => of({
              ytd: { tracks: {}, albums: { 'album:one': '100' } },
              monthly: { '01': { tracks: {}, albums: { 'album:one': '20' } } },
            }),
          },
        },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } },
      ],
    });
    const component = TestBed.createComponent(YtdAlbums).componentInstance;
    component.ngOnInit();

    expect(component.periodOptions()).toEqual([
      { value: 'ytd', label: 'YTD (entire year)' },
      { value: '01', label: 'January' },
    ]);
    expect(component.albumTotals()[0]?.ytdCount).toBe(100);

    component.selectPeriod('01');

    expect(component.albumTotals()[0]?.ytdCount).toBe(20);
  });
});
