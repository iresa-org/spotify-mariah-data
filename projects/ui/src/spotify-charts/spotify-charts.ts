import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, computed, DestroyRef, effect, ElementRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import { catchError, fromEvent, map, startWith, Subscription, timeout } from 'rxjs';

type ChartType = 'songs' | 'artists';
type RankMovement = 'up' | 'down' | 'tie';
type Position = [number, number];
type Ring = Position[];
type Polygon = Ring[];
type RankBand = 'rank-1' | 'top-10' | 'top-50' | 'top-100' | 'top-200';

interface SongEntry {
  rank: number;
  name: string;
  artists: string[];
  streams: number;
  uri: string;
  previousRank: number;
  peakRank: number;
  appearancesOnChart: number;
  consecutiveAppearancesOnChart: number;
  entryStatus: string;
  rankDiff?: number;
  peakDate: string;
  entryRank: number;
  entryDate: string;
}

interface ArtistEntry {
  rank: number;
  name: string;
  uri: string;
  previousRank: number;
  peakRank: number;
  appearancesOnChart: number;
  consecutiveAppearancesOnChart: number;
  rankDiff?: number;
}

interface CountryChart<T> {
  entries: T[];
  updatedDate: string;
}

interface ChartPayload<T> {
  updatedDate: string;
  countries: Record<string, CountryChart<T>>;
}

interface GeoJsonFeature {
  properties: Record<string, string | null>;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  } | null;
}

interface GeoJsonFeatureCollection {
  features: GeoJsonFeature[];
}

interface MapFeature {
  code: string;
  name: string;
  path: string;
  rankBand: RankBand | null;
}

interface ChartRow {
  countryCode: string;
  countryName: string;
  rank: number;
  name: string;
  artists?: string;
  uri?: string;
  streams?: number;
  previousRank?: number;
  peakRank?: number;
  appearancesOnChart?: number;
  consecutiveAppearancesOnChart?: number;
  entryStatus?: string;
  rankDiff?: number;
  peakDate?: string;
  entryRank?: number;
  entryDate?: string;
}

interface SongSectionCountry {
  countryCode: string;
  countryName: string;
  rank: number;
  streams?: number;
  previousRank?: number;
  peakRank?: number;
  appearancesOnChart?: number;
  consecutiveAppearancesOnChart?: number;
  entryStatus?: string;
  rankDiff?: number;
  peakDate?: string;
  entryRank?: number;
  entryDate?: string;
}

interface SongSection {
  key: string;
  name: string;
  artists: string;
  uri?: string;
  numberOnes: number;
  countries: SongSectionCountry[];
}

const SONGS_URL = 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/charts/daily-song-charts.json';
const ARTISTS_URL = 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/charts/daily-artist-charts.json';
const SONGS_FALLBACK_URL = 'https://cdn.jsdelivr.net/gh/iresa-org/spotify-mariah-data@test_data/charts/daily-song-charts.json';
const ARTISTS_FALLBACK_URL = 'https://cdn.jsdelivr.net/gh/iresa-org/spotify-mariah-data@test_data/charts/daily-artist-charts.json';
const GEO_URL = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson';
const MAP_WIDTH = 960;
const MAP_HEIGHT = 480;
const CHART_REQUEST_TIMEOUT_MS = 8000;

@Component({
  selector: 'lib-spotify-charts',
  imports: [FontAwesomeModule],
  templateUrl: './spotify-charts.html',
  styleUrl: './spotify-charts.scss',
})
export class SpotifyCharts implements OnInit {
  private readonly document = inject(DOCUMENT);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly displayNames = typeof Intl.DisplayNames === 'undefined'
    ? null
    : new Intl.DisplayNames(['en'], { type: 'region' });
  private mapRequest: Subscription | null = null;

  readonly chartType = signal<ChartType>('songs');
  readonly payload = signal<ChartPayload<SongEntry | ArtistEntry> | null>(null);
  readonly mapFeatures = signal<MapFeature[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly showScrollToTop = signal(false);
  readonly expandedSongs = signal<Record<string, boolean>>({});
  readonly selectedSongKey = signal<string | null>(null);
  private geoJson: GeoJsonFeatureCollection | null = null;

  private readonly refreshMapFeatures = effect(() => {
    const geoJson = this.geoJson;
    const payload = this.payload();
    const selectedSongKey = this.selectedSongKey();

    if (!geoJson || !payload) {
      this.mapFeatures.set([]);
      return;
    }

    this.mapFeatures.set(this.createMapFeatures(geoJson, payload.countries, selectedSongKey));
  });
  readonly expandIcon = faChevronDown;
  readonly collapseIcon = faChevronUp;

  readonly isSongs = computed(() => this.chartType() === 'songs');
  readonly title = computed(() => this.isSongs() ? 'Song charts' : 'Artist charts');
  readonly subtitle = computed(() => this.isSongs()
    ? 'Where Mariah Carey songs are charting in Spotify\'s daily Top 200.'
    : 'Where Mariah Carey is charting as an artist in Spotify\'s daily Top 200.');
  readonly rows = computed<ChartRow[]>(() => {
    const countries = this.payload()?.countries ?? {};
    return Object.entries(countries).flatMap(([countryCode, country]) => country.entries.map((entry) => {
      const song = entry as SongEntry;
      const artist = entry as ArtistEntry;
      return {
        countryCode,
        countryName: this.countryName(countryCode),
        rank: entry.rank,
        name: entry.name,
        artists: song.artists?.join(', '),
        uri: song.uri,
        streams: song.streams,
        previousRank: artist.previousRank,
        peakRank: artist.peakRank,
        appearancesOnChart: artist.appearancesOnChart,
        consecutiveAppearancesOnChart: song.consecutiveAppearancesOnChart,
        entryStatus: song.entryStatus,
        rankDiff: entry.rankDiff,
        peakDate: song.peakDate,
        entryRank: song.entryRank,
        entryDate: song.entryDate,
      };
    })).sort((a, b) => this.compareCountryRows(a, b));
  });
  readonly artistNumberOnes = computed(() => this.rows().filter((row) => row.rank === 1).length);

  readonly songSections = computed<SongSection[]>(() => {
    if (!this.isSongs()) return [];

    const sections = new Map<string, SongSection>();
    const countries = this.payload()?.countries ?? {};

    for (const [countryCode, country] of Object.entries(countries)) {
      for (const entry of country.entries) {
        const song = entry as SongEntry;
        const key = song.uri || `${song.name}::${song.artists.join(',')}`;
        const section = sections.get(key) ?? {
          key,
          name: song.name,
          artists: song.artists?.join(', ') ?? '',
          uri: song.uri,
          numberOnes: 0,
          countries: [],
        };

        if (song.rank === 1) section.numberOnes += 1;
        section.countries.push({
          countryCode,
          countryName: this.countryName(countryCode),
          rank: song.rank,
          streams: song.streams,
          previousRank: song.previousRank,
          peakRank: song.peakRank,
          appearancesOnChart: song.appearancesOnChart,
          consecutiveAppearancesOnChart: song.consecutiveAppearancesOnChart,
          entryStatus: song.entryStatus,
          rankDiff: song.rankDiff,
          peakDate: song.peakDate,
          entryRank: song.entryRank,
          entryDate: song.entryDate,
        });

        sections.set(key, section);
      }
    }

    return [...sections.values()].sort((a, b) => {
      const aBestRank = Math.min(...a.countries.map((country) => country.rank));
      const bBestRank = Math.min(...b.countries.map((country) => country.rank));
      return aBestRank - bBestRank || a.name.localeCompare(b.name);
    });
  });

  readonly filteredSongSections = computed(() => {
    const selectedSongKey = this.selectedSongKey();
    const songSections = this.songSections();
    return selectedSongKey ? songSections.filter((song) => song.key === selectedSongKey) : songSections;
  });
  readonly selectedSongName = computed(() => {
    const selectedSongKey = this.selectedSongKey();
    return this.songSections().find((song) => song.key === selectedSongKey)?.name ?? 'All songs';
  });

  readonly countries = computed(() => {
    const selectedSongKey = this.selectedSongKey();
    if (selectedSongKey) {
      return this.songSections().find((song) => song.key === selectedSongKey)?.countries.length ?? 0;
    }

    return Object.keys(this.payload()?.countries ?? {}).length;
  });

  private compareCountryRows(a: ChartRow, b: ChartRow): number {
    const aGlobal = this.isGlobalCode(a.countryCode);
    const bGlobal = this.isGlobalCode(b.countryCode);
    if (aGlobal !== bGlobal) return aGlobal ? -1 : 1;
    return a.countryName.localeCompare(b.countryName) || a.rank - b.rank;
  }

  private isGlobalCode(code: string): boolean {
    return ['global', 'world'].includes(code.trim().toLowerCase());
  }

  ngOnInit(): void {
    const scrollTarget = this.document.defaultView ?? this.document;
    if (scrollTarget) {
      fromEvent(scrollTarget, 'scroll', { capture: true })
        .pipe(
          startWith(null),
          map(() => this.getCurrentScrollTop() > 280),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe((shouldShow) => {
          this.showScrollToTop.set(shouldShow);
        });
    }

    this.selectedSongKey.set(null);
    const routeType = this.route.snapshot.data['chartType'];
    this.chartType.set(routeType === 'artists' ? 'artists' : 'songs');
    const chartUrl = this.chartType() === 'songs' ? SONGS_URL : ARTISTS_URL;
    const fallbackUrl = this.chartType() === 'songs' ? SONGS_FALLBACK_URL : ARTISTS_FALLBACK_URL;
    const cacheBustParams = new HttpParams().set('salt', Date.now().toString());

    this.http.get<ChartPayload<SongEntry | ArtistEntry>>(chartUrl, { params: cacheBustParams }).pipe(
      timeout({ first: CHART_REQUEST_TIMEOUT_MS }),
      catchError(() => this.http.get<ChartPayload<SongEntry | ArtistEntry>>(fallbackUrl, { params: cacheBustParams }).pipe(
        timeout({ first: CHART_REQUEST_TIMEOUT_MS }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (payload) => {
        this.payload.set(payload);
        this.loadMap(payload);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  private getScrollContainer(): HTMLElement | null {
    const host = this.elementRef.nativeElement;
    let current: HTMLElement | null = host.parentElement;
    while (current) {
      const style = getComputedStyle(current);
      if (
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        current.scrollHeight > current.clientHeight
      ) {
        return current;
      }
      current = current.parentElement;
    }
    return null;
  }

  private getCurrentScrollTop(): number {
    const container = this.getScrollContainer();
    const containerScroll = container ? container.scrollTop : 0;
    const windowScroll = this.document.defaultView?.scrollY ?? this.document.documentElement?.scrollTop ?? 0;
    return Math.max(containerScroll, windowScroll);
  }

  scrollToTop(): void {
    const container = this.getScrollContainer();
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
    }
    this.document.defaultView?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private loadMap(payload: ChartPayload<SongEntry | ArtistEntry>): void {
    if (this.mapRequest && !this.mapRequest.closed) return;

    this.mapRequest = this.http
      .get<GeoJsonFeatureCollection>(GEO_URL)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (geoJson) => {
          this.geoJson = geoJson;
          this.mapFeatures.set(this.createMapFeatures(geoJson, payload.countries, this.selectedSongKey()));
        },
        error: () => {
          this.geoJson = null;
          this.mapFeatures.set([]);
        },
      });
  }

  countryName(code: string): string {
    const normalized = code?.trim();
    if (!normalized) return '';
    if (['global', 'world'].includes(normalized.toLowerCase())) return 'Global';

    try {
      const name = this.displayNames?.of(normalized.toUpperCase()) ?? normalized;
      return name.charAt(0).toUpperCase() + name.slice(1);
    } catch {
      return normalized;
    }
  }

  countryFlagUrl(code: string): string | null {
    const normalized = code?.trim();
    if (!normalized || ['global', 'world'].includes(normalized.toLowerCase())) {
      return null;
    }

    const flagCode = normalized.toUpperCase();
    if (flagCode.length !== 2) {
      return null;
    }

    return `url("${this.appBasePath()}/assets/flags/4x3/${flagCode.toLowerCase()}.svg")`;
  }

  countryNeedsGlobe(code: string): boolean {
    const normalized = code?.trim();
    return !!normalized && ['global', 'world'].includes(normalized.toLowerCase());
  }

  private appBasePath(): string {
    const pathname = window.location.pathname.replace(/\/+$/, '');
    return pathname.startsWith('/spotify-mariah-data') ? '/spotify-mariah-data' : '';
  }

  formatNumber(value: number | undefined): string {
    if (value === undefined || value === -1) return '-';
    return new Intl.NumberFormat('en-US').format(value);
  }

  isSongExpanded(songKey: string): boolean {
    return this.expandedSongs()[songKey] ?? true;
  }

  toggleSong(songKey: string): void {
    this.expandedSongs.update((current) => ({
      ...current,
      [songKey]: !(current[songKey] ?? true),
    }));
  }

  onSongSelectionChange(value: string): void {
    this.selectedSongKey.set(value === 'all' ? null : value);
  }

  selectSong(value: string, dropdown: HTMLDetailsElement): void {
    this.onSongSelectionChange(value);
    dropdown.open = false;
    dropdown.querySelector('summary')?.focus();
  }

  rankMovement(status: string | undefined): RankMovement {
    if (status === 'MOVED_UP') return 'up';
    if (status === 'MOVED_DOWN') return 'down';
    return 'tie';
  }

  rankMovementLabel(rank: number, status: string | undefined): string {
    const movement = this.rankMovement(status);
    const label = movement === 'up' ? 'moved up' : movement === 'down' ? 'moved down' : 'no change';
    return `Rank ${rank}, ${label}`;
  }

  rankLabel(rank: number, status: string | undefined, rankDiff: number | undefined): string {
    const movementLabel = this.rankMovementLabel(rank, status);
    return rankDiff === undefined ? movementLabel : `${movementLabel}, rank difference ${rankDiff}`;
  }

  formatDate(value: string | undefined): string {
    return value ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`)) : '-';
  }

  formatStatus(value: string | undefined): string {
    return value ? value.replaceAll('_', ' ').toLowerCase().replace(/(^| )\w/g, (letter) => letter.toUpperCase()) : '-';
  }

  spotifyUrl(uri: string | undefined): string | null {
    const trackId = uri?.replace('spotify:track:', '');
    return trackId ? `https://open.spotify.com/track/${trackId}` : null;
  }

  private createMapFeatures(
    geoJson: GeoJsonFeatureCollection,
    countries: Record<string, CountryChart<SongEntry | ArtistEntry>>,
    selectedSongKey: string | null,
  ): MapFeature[] {
    return geoJson.features.flatMap((feature) => {
      if (!feature.geometry) return [];
      const properties = feature.properties;
      const code = (properties['ISO_A2'] ?? properties['ISO_A2_EH'] ?? properties['ISO3166-1-Alpha-2'] ?? '').toUpperCase();
      if (!code || code === '-99') return [];

      const entries = countries[code]?.entries ?? [];
      const relevantEntries = selectedSongKey
        ? entries.filter((entry) => {
          const song = entry as SongEntry;
          if (!song.name) return false;
          const key = song.uri || `${song.name}::${song.artists?.join(',') ?? ''}`;
          return key === selectedSongKey;
        })
        : entries;

      const bestRank = relevantEntries.reduce<number | null>(
        (best, entry) => best === null || entry.rank < best ? entry.rank : best,
        null,
      ) ?? null;

      return [{
        code,
        name: this.countryName(code),
        path: this.geometryPath(feature.geometry),
        rankBand: bestRank === null ? null : this.rankBand(bestRank),
      }];
    });
  }

  private rankBand(rank: number): RankBand | null {
    if (rank < 1 || rank > 200) return null;
    if (rank === 1) return 'rank-1';
    if (rank <= 10) return 'top-10';
    if (rank <= 50) return 'top-50';
    if (rank <= 100) return 'top-100';
    if (rank <= 200) return 'top-200';
    return null;
  }

  private geometryPath(geometry: GeoJsonFeature['geometry']): string {
    if (!geometry) return '';
    const polygons: Polygon[] = geometry.type === 'Polygon'
      ? [geometry.coordinates as Polygon]
      : geometry.coordinates as Polygon[];
    return polygons.flatMap((polygon) => polygon.map((ring) => this.ringPath(ring))).join(' ');
  }

  private ringPath(ring: Ring): string {
    return ring.map(([longitude, latitude], index) => {
      const x = (longitude + 180) / 360 * MAP_WIDTH;
      const y = (90 - latitude) / 180 * MAP_HEIGHT;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(' ') + ' Z';
  }
}
