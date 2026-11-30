import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { vi } from 'vitest';
import { SpotifyCharts } from './spotify-charts';

const SONGS_URL =
  'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/charts/daily-song-charts.json';
const SONGS_FALLBACK_URL =
  'https://cdn.jsdelivr.net/gh/iresa-org/spotify-mariah-data@test_data/charts/daily-song-charts.json';
const GEO_URL =
  'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson';

describe('SpotifyCharts', () => {
  let fixture: ComponentFixture<SpotifyCharts>;
  let component: SpotifyCharts;
  let http: HttpTestingController;
  let scrollContainer: HTMLDivElement | undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SpotifyCharts],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
      ],
    });
    fixture = TestBed.createComponent(SpotifyCharts);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    scrollContainer?.remove();
    vi.restoreAllMocks();
  });

  it('shows a scroll-to-top button and scrolls the chart container', () => {
    scrollContainer = document.createElement('div');
    scrollContainer.style.overflowY = 'auto';
    Object.defineProperty(scrollContainer, 'scrollHeight', { value: 1000 });
    Object.defineProperty(scrollContainer, 'clientHeight', { value: 100 });
    scrollContainer.scrollTo = vi.fn();
    scrollContainer.append(fixture.nativeElement);
    document.body.append(scrollContainer);

    fixture.detectChanges();
    http.expectOne((request) => request.url === SONGS_URL).flush({
      updatedDate: '2026-01-02',
      countries: {},
    });
    http.expectOne((request) => request.url === GEO_URL).flush({ features: [] });

    expect(component.showScrollToTop()).toBe(false);
    scrollContainer.scrollTop = 281;
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();

    const scrollToTop = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const button = fixture.nativeElement.querySelector('.scroll-top-btn') as HTMLButtonElement;
    expect(button).not.toBeNull();
    button.click();

    expect(scrollContainer.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(scrollToTop).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('scrolls the window when no chart container is scrollable', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

    component.scrollToTop();

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('formats country labels, flags, numbers, and statuses', () => {
    expect(component.countryName('global')).toBe('Global');
    expect(component.countryFlagUrl('US')).toContain('/assets/flags/4x3/us.svg');
    expect(component.countryFlagUrl('global')).toBeNull();
    expect(component.countryNeedsGlobe('world')).toBe(true);
    expect(component.formatNumber(1234567)).toBe('1,234,567');
    expect(component.formatNumber(-1)).toBe('-');
    expect(component.formatStatus('MOVED_UP')).toBe('Moved Up');
  });

  it('reports rank movement and formats its accessible label', () => {
    expect(component.rankMovementLabel(4, 'MOVED_UP')).toBe('Rank 4, moved up');
    expect(component.rankLabel(4, 'MOVED_DOWN', 2)).toBe('Rank 4, moved down, rank difference 2');
    expect(component.rankMovement('UNCHANGED')).toBe('tie');
  });

  it('toggles song expansion and selected song filters', () => {
    expect(component.isSongExpanded('song')).toBe(true);
    component.toggleSong('song');
    expect(component.isSongExpanded('song')).toBe(false);
    component.toggleSong('song');
    expect(component.isSongExpanded('song')).toBe(true);

    component.onSongSelectionChange('song');
    expect(component.selectedSongKey()).toBe('song');
    component.onSongSelectionChange('all');
    expect(component.selectedSongKey()).toBeNull();
  });

  it('counts artist chart entries ranked number one', () => {
    component.chartType.set('artists');
    component.payload.set({
      updatedDate: '2026-01-02',
      countries: {
        US: {
          updatedDate: '2026-01-02',
          entries: [
            { rank: 1, name: 'Mariah Carey', uri: 'spotify:artist:mariah', previousRank: 2, peakRank: 1, appearancesOnChart: 4, consecutiveAppearancesOnChart: 2 },
          ],
        },
        CA: {
          updatedDate: '2026-01-02',
          entries: [
            { rank: 5, name: 'Mariah Carey', uri: 'spotify:artist:mariah', previousRank: 4, peakRank: 1, appearancesOnChart: 4, consecutiveAppearancesOnChart: 2 },
          ],
        },
      },
    });

    expect(component.artistNumberOnes()).toBe(1);
  });

  it('creates Spotify track links only for track URIs', () => {
    expect(component.spotifyUrl('spotify:track:abc')).toBe('https://open.spotify.com/track/abc');
    expect(component.spotifyUrl(undefined)).toBeNull();
  });

  it('loads chart entries and map features and groups matching songs by track URI', () => {
    const song = {
      rank: 1,
      name: 'Song A',
      artists: ['Mariah Carey'],
      streams: 100,
      uri: 'spotify:track:a',
      previousRank: 2,
      peakRank: 1,
      appearancesOnChart: 10,
      consecutiveAppearancesOnChart: 5,
      entryStatus: 'MOVED_UP',
      rankDiff: 1,
      peakDate: '2026-01-01',
      entryRank: 10,
      entryDate: '2025-12-01',
    };
    const payload = {
      updatedDate: '2026-01-02',
      countries: {
        US: { updatedDate: '2026-01-02', entries: [song] },
        CA: { updatedDate: '2026-01-02', entries: [{ ...song, rank: 5 }] },
        global: { updatedDate: '2026-01-02', entries: [{ ...song, rank: 3 }] },
      },
    };
    const polygon = {
      type: 'Polygon',
      coordinates: [[[-100, 40], [-90, 40], [-90, 50], [-100, 40]]],
    };

    fixture.detectChanges();
    http.expectOne((request) => request.url === SONGS_URL).flush(payload);
    http.expectOne((request) => request.url === GEO_URL).flush({
      features: [
        { properties: { ISO_A2: 'US' }, geometry: polygon },
        { properties: { ISO_A2: 'CA' }, geometry: polygon },
        { properties: { ISO_A2: '-99' }, geometry: polygon },
        { properties: { ISO_A2: 'XX' }, geometry: null },
      ],
    });
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe(false);
    expect(component.rows().map((row) => row.countryCode)).toEqual(['global', 'CA', 'US']);
    expect(component.songSections()).toHaveLength(1);
    expect(component.songSections()[0]?.countries).toHaveLength(3);
    expect(component.songSections()[0]?.numberOnes).toBe(1);
    expect(Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.song-section__count > span'))
      .map((count) => count.textContent?.trim()))
      .toEqual(['1 No. 1s', '3 countries']);
    expect(component.countries()).toBe(3);
    expect(component.mapFeatures().map((feature) => feature.code)).toEqual(['US', 'CA']);
    expect(component.mapFeatures()[0]?.rankBand).toBe('rank-1');
    expect(component.mapFeatures()[0]?.path).toContain('M');

    component.onSongSelectionChange('spotify:track:a');
    fixture.detectChanges();
    expect(component.filteredSongSections()).toHaveLength(1);
    expect(component.selectedSongName()).toBe('Song A');
    expect(component.countries()).toBe(3);
    component.onSongSelectionChange('all');
    expect(component.selectedSongName()).toBe('All songs');

    component.payload.set({
      updatedDate: '2026-01-02',
      countries: {
        US: { updatedDate: '2026-01-02', entries: [{ ...song, rank: 5 }] },
      },
    });
    fixture.detectChanges();
    expect(Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.song-section__count > span'))
      .map((count) => count.textContent?.trim()))
      .toEqual(['1 countries']);
  });

  it('falls back to the mirror when the primary chart request fails', () => {
    fixture.detectChanges();
    http.expectOne((request) => request.url === SONGS_URL).flush('unavailable', {
      status: 500,
      statusText: 'Server Error',
    });
    http.expectOne((request) => request.url === SONGS_FALLBACK_URL).flush({
      updatedDate: '2026-01-02',
      countries: {},
    });
    http.expectOne((request) => request.url === GEO_URL).flush({ features: [] });

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe(false);
    expect(component.countries()).toBe(0);
  });

  it('reports an error when both chart sources fail', () => {
    fixture.detectChanges();
    http.expectOne((request) => request.url === SONGS_URL).flush('unavailable', {
      status: 500,
      statusText: 'Server Error',
    });
    http.expectOne((request) => request.url === SONGS_FALLBACK_URL).flush('unavailable', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe(true);
  });

  it('maps chart ranks to map bands and handles invalid country codes', () => {
    expect(component['rankBand'](1)).toBe('rank-1');
    expect(component['rankBand'](10)).toBe('top-10');
    expect(component['rankBand'](11)).toBe('top-50');
    expect(component['rankBand'](51)).toBe('top-100');
    expect(component['rankBand'](101)).toBe('top-200');
    expect(component['rankBand'](201)).toBeNull();
    expect(component.countryName('USA')).toBe('USA');
    expect(component.countryName(' ')).toBe('');
    expect(component.countryFlagUrl('USA')).toBeNull();
    expect(component.formatDate('2026-03-15')).toBe('Mar 15, 2026');
  });
});
