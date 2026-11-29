import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { Observable, of, take, tap } from 'rxjs';

interface AlbumDataRecord {
  albumDetails: {
    tracks: string[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export const DAILY_DATA_BRANCH = new InjectionToken<string>('DAILY_DATA_BRANCH', {
  providedIn: 'root',
  factory: () => 'data',
});

@Injectable({
  providedIn: 'root',
})
export class DailyDataApi {

  private trackListResp: Record<string, any> | null = null

  private albumsResp: AlbumDataRecord[] | null = null;

  private epsResp: AlbumDataRecord[] | null = null;

  private currMap = new Map<string, any>;

  private allList: any[] | null = null;

  private leadList: any[] | null = null;

  private soloList: any[] | null = null;

  private featuredList: any[] | null = null;

  private holidayList: any[] | null = null;

  private videoList: any[] | null = null;

  private http = inject(HttpClient);

  private dataBranch = inject(DAILY_DATA_BRANCH);

  loadTracks(): Observable<any> {
    if (this.currMap.size > 0) {
      return of(true).pipe(take(1))
    }
    let params = new HttpParams();
    params = params.append('salt', (new Date()).getTime())
    const dataUrl = `https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/${this.dataBranch}/result/current.json`;
    return this.http.get(dataUrl, { params }).pipe(
      tap((data) => this.processTrackList(data))
    )
  }

  loadAlbums(): Observable<AlbumDataRecord[]> {
    if (this.albumsResp) {
      return of(this.albumsResp).pipe(take(1));
    }

    const params = new HttpParams().set('salt', Date.now().toString());
    const albumsUrl = 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/result/albums.json';
    return this.http.get<AlbumDataRecord[]>(albumsUrl, { params }).pipe(
      tap((albums) => this.albumsResp = albums)
    );
  }

  loadEps(): Observable<AlbumDataRecord[]> {
    if (this.epsResp) {
      return of(this.epsResp).pipe(take(1));
    }

    const params = new HttpParams().set('salt', Date.now().toString());
    const epsUrl = 'https://raw.githubusercontent.com/iresa-org/spotify-mariah-data/refs/heads/test_data/result/eps.json';
    return this.http.get<AlbumDataRecord[]>(epsUrl, { params }).pipe(
      tap((eps) => this.epsResp = eps)
    );
  }

  processTrackList(resp: Record<string, any>) {
    this.trackListResp = resp;

    resp['tracks'].forEach((item: any) => {
      const { trackDetails, dailyChanges, categories, countMerged } = item;
      const { uid, itemV2, itemV3 } = trackDetails;
      if (uid && !this.currMap.has(uid)) {
        this.currMap.set(uid, {
          uid,
          name: itemV2?.data?.name,
          playcount: dailyChanges.count,
          change: dailyChanges.change,
          percent: dailyChanges.percentChange,
          artists: itemV2?.data?.artists.items,
          album: itemV2?.data.albumOfTrack,
          discNumber: itemV2?.data?.discNumber,
          trackNumber: itemV2?.data?.trackNumber,
          associationsV3: itemV2?.data?.associationsV3,
          firstPublishedAt: itemV3?.data?.identityTrait?.contentHierarchyParent?.publishingMetadataTrait?.firstPublishedAt?.isoString,
          isVideo: categories.includes('V'),
          categories,
          countMerged
        });
      }
    });
  }

  getAll = () => {
    if (!this.allList) {
      this.allList = Array.from(this.currMap!.values()).filter(item => !item.countMerged);
    }
    return this.allList
  }

  getLead = () => {
    if (!this.leadList) {
      this.leadList = Array.from(this.getAll()).filter(item => item.categories.includes('L'));
    }
    return this.leadList
  }

  getSolo = () => {
    if (!this.soloList) {
      this.soloList = Array.from(this.getLead()).filter(item => item.categories.includes('S'));
    }
    return this.soloList
  }

  getFeatured = () => {
    if (!this.featuredList) {
      this.featuredList = Array.from(this.getAll()).filter(item => item.categories.includes('F'));
    }
    return this.featuredList
  }

  getHoliday = () => {
    if (!this.holidayList) {
      this.holidayList = Array.from(this.getAll()).filter(item => item.categories.includes('H'));
    }
    return this.holidayList
  }

  getVideos = () => {
    if (!this.videoList) {
      this.videoList = Array.from(this.getAll()).filter(item => item.categories.includes('V'));
    }
    return this.videoList
  }

  getAlbums = () => {
    const albums: AlbumDataRecord[] = this.albumsResp ?? this.trackListResp?.['albums'] ?? [];
    return albums.map(album => ({ ...album, albumDetails: { ...album.albumDetails, tracks: album.albumDetails.tracks.map((track: string) => this.currMap.get(track)) } }))
  }

  getEps = () => {
    const eps: AlbumDataRecord[] = this.epsResp ?? [];
    return eps.map(ep => ({ ...ep, albumDetails: { ...ep.albumDetails, tracks: ep.albumDetails.tracks.map((track: string) => this.currMap.get(track)) } }))
  }

  getPlayCountsByAllType() {
    return this.trackListResp?.['playCounts'];
  }

  getCurrMap() {
    return this.currMap;
  }

  getLastUpdated() {
    return this.trackListResp?.['lastUpdate']
  }

  getTrackByUid(uid: string): any {
    return this.currMap.get(uid) ?? null;
  }

  getTopTracks(): { name: string; playcount: number; diff: string }[] {
    const items: any[] = this.trackListResp?.['artist']?.discography?.topTracks?.items ?? [];
    const map = new Map<string, string>();
    this.trackListResp?.['topTracks']?.forEach((element: any) => {
      map.set(element.uid, element.diff)
    });
    return items.map(item => ({ name: item.track.name, playcount: +item.track.playcount, diff: map.get(item.uid) ?? '' }));
  }

  getFollowers(): { count: string, change: string } {
    return this.trackListResp?.['followers'];
  }

  getMonthlyListeners(): { count: string, change: string } {
    return this.trackListResp?.['monthlyListeners'];
  }

  getWorldRank(): number {
    return this.trackListResp?.['artist']?.stats?.worldRank ?? 0;
  }

  getTopCities(): { city: string; country: string; region: string; numberOfListeners: number }[] {
    return (this.trackListResp?.['artist']?.stats?.topCities?.items ?? []).map((item: any) => ({
      city: item.city,
      country: item.country,
      region: item.region,
      numberOfListeners: Number(item.numberOfListeners),
    }));
  }

  getExternalLinks(): { name: string; url: string }[] {
    return this.trackListResp?.['artist']?.profile?.externalLinks?.items ?? [];
  }

  getAvatarImage(): string | null {
    const sources: { url: string; width: number }[] =
      this.trackListResp?.['artist']?.visuals?.avatarImage?.sources ?? [];
    const source = sources.find(s => s.width === 320) ?? sources[0];
    return source?.url ?? null;
  }

  getHeaderImage(): string | null {
    const sources: { url: string; maxWidth: number }[] =
      this.trackListResp?.['artist']?.headerImage?.data?.sources ?? [];
    const source = sources.find(s => s.maxWidth === 1920) ?? sources[0];
    return source?.url ?? null;
  }

  includeStr(value: string, search: string): boolean {
    return typeof value == "string" && value.indexOf(search) > -1
  }
}
