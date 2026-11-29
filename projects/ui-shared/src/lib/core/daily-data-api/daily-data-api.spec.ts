import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DailyDataApi } from './daily-data-api';

describe('DailyDataApi', () => {
  let service: DailyDataApi;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DailyDataApi);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('loads the albums JSON and exposes its album records', () => {
    const albums = [
      {
        albumDetails: { name: 'Mariah Carey', uri: 'spotify:album:example', tracks: [] },
        dailyChanges: { count: '100', change: '10', percentChange: '0.1' },
      },
    ];

    service.loadAlbums().subscribe((result) => expect(result).toEqual(albums));

    const request = httpTestingController.expectOne((req) =>
      req.url === 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/result/albums.json'
    );
    request.flush(albums);

    expect(service.getAlbums()).toEqual(albums);
  });

  it('loads the EPs JSON and exposes its EP records', () => {
    const eps = [
      {
        albumDetails: { name: 'Someday EP', uri: 'spotify:album:example-ep', tracks: [] },
        dailyChanges: { count: '100', change: '10', percentChange: '0.1' },
      },
    ];

    service.loadEps().subscribe((result) => expect(result).toEqual(eps));

    const request = httpTestingController.expectOne((req) =>
      req.url === 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/result/eps.json'
    );
    request.flush(eps);

    expect(service.getEps()).toEqual(eps);
  });

  it('loads track data once and exposes normalized category lists', () => {
    const response = {
      tracks: [
        {
          trackDetails: {
            uid: 'track-1',
            itemV2: {
              data: {
                name: 'Mariah song',
                artists: { items: [] },
                albumOfTrack: { name: 'Album' },
                discNumber: 1,
                trackNumber: 2,
              },
            },
          },
          dailyChanges: { count: 100, change: 10, percentChange: 0.1 },
          categories: ['L', 'S', 'V'],
          countMerged: false,
        },
        {
          trackDetails: {
            uid: 'merged',
            itemV2: { data: { name: 'Merged song', artists: { items: [] } } },
          },
          dailyChanges: { count: 50, change: 5, percentChange: 0.1 },
          categories: ['F'],
          countMerged: true,
        },
        {
          trackDetails: {
            uid: 'holiday-track',
            itemV2: {
              data: {
                name: 'Holiday song',
                artists: { items: [] },
                albumOfTrack: { name: 'Holiday album' },
                discNumber: 1,
                trackNumber: 3,
              },
            },
          },
          dailyChanges: { count: 75, change: 5, percentChange: 0.1 },
          categories: ['H'],
          countMerged: false,
        },
      ],
      lastUpdate: '2026-08-07',
    };

    service.loadTracks().subscribe();
    httpTestingController.expectOne((request) =>
      request.url === 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/data/result/current.json'
    ).flush(response);

    expect(service.getAll().map((track) => track.uid)).toEqual(['track-1', 'holiday-track']);
    expect(service.getLead().map((track) => track.uid)).toEqual(['track-1']);
    expect(service.getSolo().map((track) => track.uid)).toEqual(['track-1']);
    expect(service.getFeatured()).toEqual([]);
    expect(service.getHoliday().map((track) => track.uid)).toEqual(['holiday-track']);
    expect(service.getVideos().map((track) => track.uid)).toEqual(['track-1']);
    expect(service.getTrackByUid('track-1')).toMatchObject({
      name: 'Mariah song',
      playcount: 100,
      change: 10,
      discNumber: 1,
      trackNumber: 2,
    });
    expect(service.getTrackByUid('unknown')).toBeNull();
    expect(service.getLastUpdated()).toBe('2026-08-07');

    service.loadTracks().subscribe();
    httpTestingController.expectNone((request) => request.url.endsWith('/result/current.json'));
  });

  it('exposes artist metadata, top tracks, track-linked album records, and flag helpers', () => {
    const track = {
      trackDetails: {
        uid: 'track-1',
        itemV2: { data: { name: 'Mariah song', artists: { items: [] } } },
      },
      dailyChanges: { count: 100, change: 10, percentChange: 0.1 },
      categories: [],
      countMerged: false,
    };
    const album = {
      albumDetails: { name: 'Album', uri: 'album:one', tracks: ['track-1'] },
      dailyChanges: { count: 100, change: 10, percentChange: 0.1 },
    };
    service.processTrackList({
      tracks: [track],
      albums: [album],
      lastUpdate: '2026-08-07',
      playCounts: { total: { count: 100, change: 10 } },
      followers: { count: '200', change: '5' },
      monthlyListeners: { count: '300', change: '6' },
      topTracks: [{ uid: 'top-1', diff: '+2' }],
      artist: {
        discography: { topTracks: { items: [{ uid: 'top-1', track: { name: 'Top', playcount: '500' } }] } },
        stats: {
          worldRank: 1,
          topCities: { items: [{ city: 'New York', country: 'US', region: 'NY', numberOfListeners: '20' }] },
        },
        profile: { externalLinks: { items: [{ name: 'Instagram', url: 'https://example.com' }] } },
        visuals: { avatarImage: { sources: [{ url: 'avatar.jpg', width: 320 }] } },
        headerImage: { data: { sources: [{ url: 'header.jpg', maxWidth: 1920 }] } },
      },
    });

    expect(service.getAlbums()[0]?.albumDetails.tracks[0]).toMatchObject({ uid: 'track-1' });
    expect(service.getPlayCountsByAllType()).toEqual({ total: { count: 100, change: 10 } });
    expect(service.getTopTracks()).toEqual([{ name: 'Top', playcount: 500, diff: '+2' }]);
    expect(service.getFollowers()).toEqual({ count: '200', change: '5' });
    expect(service.getMonthlyListeners()).toEqual({ count: '300', change: '6' });
    expect(service.getWorldRank()).toBe(1);
    expect(service.getTopCities()[0]?.numberOfListeners).toBe(20);
    expect(service.getExternalLinks()[0]?.name).toBe('Instagram');
    expect(service.getAvatarImage()).toBe('avatar.jpg');
    expect(service.getHeaderImage()).toBe('header.jpg');
    expect(service.includeStr('Mariah Carey', 'Carey')).toBe(true);
    expect(Reflect.apply(service.includeStr, service, [undefined, 'Carey'])).toBe(false);
  });
});
