import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { HistoricDataApi } from 'ui-shared';
import { of, throwError } from 'rxjs';

import { AlbumRecord } from '../album.config';
import { AlbumTrackList } from './album-track-list';

describe('AlbumTrackList', () => {
  let component: AlbumTrackList;
  let fixture: ComponentFixture<AlbumTrackList>;
  let loadHistorical: () => ReturnType<HistoricDataApi['loadHistorical']>;

  beforeEach(async () => {
    loadHistorical = () => of({});
    await TestBed.configureTestingModule({
      imports: [AlbumTrackList],
      providers: [
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } },
        { provide: HistoricDataApi, useValue: { loadHistorical: () => loadHistorical() } },
        provideNoopAnimations(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AlbumTrackList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should include a collapsed summary row for each disc', () => {
    const album: AlbumRecord = {
      albumDetails: {
        name: 'Test album',
        uri: 'album-uri',
        tracks: [
          {
            uid: 'track-1',
            name: 'Track 1',
            playcount: 10,
            change: 2,
            percent: 0.2,
            discNumber: 1,
            trackNumber: 1,
          },
          {
            uid: 'track-2',
            name: 'Track 2',
            playcount: 20,
            change: 3,
            percent: 0.15,
            discNumber: 1,
            trackNumber: 2,
          },
          {
            uid: 'track-3',
            name: 'Track 3',
            playcount: 5,
            change: 1,
            percent: 0.1,
            discNumber: 2,
            trackNumber: 1,
          },
        ],
      },
      dailyChanges: {
        count: 35,
        change: 6,
        percentChange: 0.17,
      },
    };

    fixture.componentRef.setInput('selectedAlbum', album);
    fixture.detectChanges();

    const groups = component.tableGroups();

    expect(groups[0].collapsedSummaryRows).toEqual([
      expect.objectContaining({
        trackName: 'Disc 1 total',
        total: 30,
        daily: 5,
        change: 5 / 30,
      }),
    ]);
    expect(groups[1].collapsedSummaryRows).toEqual([
      expect.objectContaining({
        trackName: 'Disc 2 total',
        total: 5,
        daily: 1,
        change: 0.1,
      }),
    ]);
  });

  it('orders tracks by disc and track number and builds the album total row', () => {
    const album: AlbumRecord = {
      albumDetails: {
        name: 'Ordered album',
        uri: 'album-ordered',
        tracks: [
          { uid: 'track-2', name: 'Second', playcount: 20, change: 2, percent: 0.1, discNumber: 1, trackNumber: 2 },
          { uid: 'track-1', name: 'First', playcount: 10, change: 1, percent: 0.1, discNumber: 1, trackNumber: 1 },
          { uid: 'track-3', name: 'Disc two', playcount: 30, change: 3, percent: 0.1, discNumber: 2, trackNumber: 1 },
        ],
      },
      dailyChanges: { count: 60, change: 6, percentChange: 0.1 },
    };
    fixture.componentRef.setInput('selectedAlbum', album);
    fixture.detectChanges();

    expect(component.albumTrackGroups().map((group) => group.tracks.map((track) => track.uid)))
      .toEqual([['track-1', 'track-2'], ['track-3']]);
    expect(component.hasMultipleDiscs()).toBe(true);
    expect(component.tableGroups().at(-1)?.rows[0]).toMatchObject({
      trackName: 'Total',
      total: 60,
      daily: 6,
    });
  });

  it('aggregates daily streams across tracks and limits chart history', () => {
    const album: AlbumRecord = {
      albumDetails: {
        name: 'Historical album',
        uri: 'album-history',
        tracks: [
          { uid: 'track-1', name: 'First', playcount: 10, change: 1, percent: 0.1 },
          { uid: 'track-2', name: 'Second', playcount: 10, change: 1, percent: 0.1 },
          { uid: 'missing', name: 'No history', playcount: 10, change: 1, percent: 0.1 },
        ],
      },
      dailyChanges: { count: 30, change: 3, percentChange: 0.1 },
    };
    component.historyStatus.set('loaded');
    component.historicalData.set({
      'track-1': { '2026-01-02': '10', '2026-01-01': '2' },
      'track-2': { '2026-01-02': '20' },
    });
    fixture.componentRef.setInput('selectedAlbum', album);
    fixture.detectChanges();

    expect(component.historicalSeries()).toEqual([
      { name: '2026-01-01', value: 2 },
      { name: '2026-01-02', value: 30 },
    ]);
    component.setHistoryWindow(30);
    expect(component.historicalChart()[0]?.name).toBe('Daily Streams (30 Days)');
    expect(component.xAxisTickFormat('2026-01-02')).toBe('01-02');
    expect(component.xAxisTickFormat('bad')).toBe('bad');
    expect(component.yAxisTickFormat(1234)).toBe('1.23K');
  });

  it('loads historical data when an album is selected and reports load errors', () => {
    const album: AlbumRecord = {
      albumDetails: { name: 'Test', uri: 'album-test', tracks: [] },
      dailyChanges: { count: 0, change: 0, percentChange: 0 },
    };
    fixture.componentRef.setInput('selectedAlbum', album);
    fixture.detectChanges();
    expect(component.historyStatus()).toBe('loaded');

    component.historyStatus.set('idle');
    loadHistorical = () => throwError(() => new Error('request failed'));
    fixture.componentRef.setInput('selectedAlbum', null);
    fixture.detectChanges();
    fixture.componentRef.setInput('selectedAlbum', album);
    fixture.detectChanges();
    expect(component.historyStatus()).toBe('error');
  });

  it('emits a close event and returns no rows without a selected album', () => {
    let closed = false;
    component.albumClosed.subscribe(() => (closed = true));

    component.closeAlbum();

    expect(closed).toBe(true);
    expect(component.albumTrackGroups()).toEqual([]);
    expect(component.tableGroups()).toEqual([]);
    expect(component.historicalSeries()).toEqual([]);
  });
});
