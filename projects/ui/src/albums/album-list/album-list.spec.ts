import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DailyDataApi, HistoricDataApi } from 'ui-shared';

import { AlbumList } from './album-list';

describe('AlbumList', () => {
  let component: AlbumList;
  let fixture: ComponentFixture<AlbumList>;

  beforeEach(async () => {
    const dailyDataApiStub = {
      getAlbums: () => [
        {
          albumDetails: {
            uri: 'album-1',
            name: 'Album One',
            tracks: [],
          },
          dailyChanges: {
            count: 1000,
            change: 100,
            percentChange: 0.1,
          },
        },
      ],
      getLastUpdated: () => '2026-08-07',
    };

    const historicDataApiStub = {
      loadAllTimeRecords: () =>
        of({
          albums: { 'album-1': { date: '2026-08-07', change: '10' } },
          eps: { 'ep-1': { date: '2026-08-07', change: '20' } },
          tracks: {},
        }),
      loadYtdRecords: () =>
        of({
          albums: { 'album-1': { date: '2026-08-07', change: '10' } },
          eps: { 'ep-1': { date: '2026-08-07', change: '20' } },
          tracks: {},
        }),
    };

    await TestBed.configureTestingModule({
      imports: [AlbumList],
      providers: [
        { provide: DailyDataApi, useValue: dailyDataApiStub },
        { provide: HistoricDataApi, useValue: historicDataApiStub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AlbumList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should recognize all-time and year records for the latest update day', () => {
    expect(component.hasRecord('album-1', 'allTime')).toBe(true);
    expect(component.hasRecord('album-1', 'ytd')).toBe(true);
  });

  it('should use EP record data when displaying EPs', () => {
    const epFixture = TestBed.createComponent(AlbumList);
    epFixture.componentRef.setInput('recordCollection', 'eps');
    epFixture.detectChanges();

    expect(epFixture.componentInstance.hasRecord('ep-1', 'allTime')).toBe(true);
    expect(epFixture.componentInstance.hasRecord('ep-1', 'ytd')).toBe(true);
  });

  it('sorts records, toggles the selected album, and clears selection', () => {
    const records = [
      {
        albumDetails: { name: 'Lower', uri: 'album-lower', tracks: [] },
        dailyChanges: { count: 10, change: 2, percentChange: 0.2 },
      },
      {
        albumDetails: { name: 'Higher', uri: 'album-higher', tracks: [] },
        dailyChanges: { count: 20, change: 10, percentChange: 0.5 },
      },
    ];
    fixture.componentRef.setInput('records', records);

    expect(component.albums().map((album) => album.albumDetails.uri)).toEqual([
      'album-higher',
      'album-lower',
    ]);

    component.toggleAlbum('album-higher');
    expect(component.selectedAlbum()?.albumDetails.name).toBe('Higher');
    component.toggleAlbum('album-higher');
    expect(component.selectedAlbum()).toBeNull();
    component.toggleAlbum('album-lower');
    component.closeAlbum();
    expect(component.selectedAlbum()).toBeNull();
  });

  it('handles absent or outdated records and missing cover art', () => {
    expect(component.hasRecord('missing')).toBe(false);
    expect(component.hasRecord('album-1', 'allTime')).toBe(true);
    expect(component.hasRecord('album-1', 'ytd')).toBe(true);

    const withoutArt = {
      albumDetails: { name: 'No art', uri: 'album:none', tracks: [] },
      dailyChanges: { count: 0, change: 0, percentChange: 0 },
    };
    expect(component.getCoverArt(withoutArt)).toBe('');
    expect(component.getLargeCoverArt(withoutArt)).toBe('');
  });

  it('chooses standard and large cover sources and validates anniversary dates', () => {
    const album = {
      albumDetails: {
        name: 'Album',
        uri: 'album:cover',
        tracks: [],
        coverArt: {
          sources: [
            { url: 'small.jpg', height: 64 },
            { url: 'medium.jpg', height: 300 },
            { url: 'large.jpg', height: 640 },
          ],
        },
      },
      dailyChanges: { count: 0, change: 0, percentChange: 0 },
    };
    expect(component.getCoverArt(album)).toBe('medium.jpg');
    expect(component.getLargeCoverArt(album)).toBe('large.jpg');
    expect(component.isAnniversary({ ...album, albumDetails: { ...album.albumDetails } })).toBe(false);
    expect(component.isAnniversary({
      ...album,
      albumDetails: { ...album.albumDetails, date: { isoString: 'invalid' } },
    })).toBe(false);
  });
});
