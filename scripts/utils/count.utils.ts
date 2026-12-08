import { SELECTED_ALBUMS } from "../config/album-list.ts";
import { SELECTED_EPS } from "../config/ep-list.ts";
import { HOLIDAY_TRACK_EXCEPTIONS, SELECTED_HOLIDAY_ALBUMS } from "../config/holiday-list.ts";
import type { AlbumData } from "../config/album.config.ts";
import type { TrackContentItem, TrackArtists } from "../config/source.config.ts";
import type { BaseDailyChange, TrackCategory, TrackDailyChange, TrackData } from "../config/track.config.ts";

const selectedHolidayAlbums = new Set(SELECTED_HOLIDAY_ALBUMS);

export function isBiggerNumber(number1: number | string, number2: number | string): boolean {
  return Number(number1) > Number(number2);
}

export function addNumbers(number1: string, number2: string): BigInt {
  return BigInt(number1) + BigInt(number2)
}

export function subtractNumbers(number1: string, number2: string): BigInt {
  return BigInt(number2) - BigInt(number1)
}

export function getHighestPlaycount(...playcounts: (string | undefined)[]): string {
  return playcounts.reduce<string>((highest, playcount) =>
    playcount !== undefined && BigInt(playcount) > BigInt(highest) ? playcount : highest, '0');
}

function getDuplicates(map: Map<string, string[]>): Set<string> {
  const arr: string[] = [];
  for (let [_, value] of map) {
    if (value.length > 1) {
      const [_, ...rest] = value;
      arr.push(...rest)
    }
  }

  return new Set(arr);
}

export function getDuplicateIds(list: TrackData[]) {
  const countIdMap = new Map<string, string[]>();

  list.forEach(item => {
    const count = item.dailyChanges.count;
    const change = item.dailyChanges.change;
    const key = `${count}-${change}`;

    if (Number(count) === 0 && Number(change) === 0) {
      countIdMap.set(key, [item.trackDetails.uid])
    } else if ((!countIdMap.has(key))) {
      countIdMap.set(key, [item.trackDetails.uid])
    } else {
      countIdMap.set(key, [...countIdMap.get(key)!, item.trackDetails.uid])
    }
  })

  return getDuplicates(countIdMap);
}

export function getTotalStreams(list: TrackData[], previousTotal?: BaseDailyChange): BaseDailyChange {
  const newSum = list.reduce((total, item) => total + BigInt(item.dailyChanges.count), BigInt(0));
  const newChange = previousTotal ? newSum - BigInt(previousTotal.count) : BigInt(0);
  const prevChange = BigInt(previousTotal?.change ?? 0);

  return {
    count: String(newSum),
    change: String(newChange),
    percentChange: String(calcPercentChange(prevChange, newChange))
  }
}

export function calcDailyChanges(item: TrackContentItem, prevMap: Map<string, TrackDailyChange>): TrackDailyChange {
  const { uid, itemV2 } = item;
  const currTotal = getHighestPlaycount(itemV2?.data?.playcount, prevMap.get(uid)?.count);
  let prevTotal = BigInt(currTotal), prevChange = BigInt(0);
  if (prevMap.has(uid)) {
    const prev = prevMap.get(uid);
    prevTotal = BigInt(prev!.count);
    prevChange = BigInt(prev!.change);
  }
  const change = BigInt(currTotal) - BigInt(prevTotal);
  const percentChange = calcPercentChange(prevChange, change)

  return {
    count: String(currTotal),
    change: String(change),
    prevChange: String(prevChange),
    percentChange: String(percentChange)
  }
}

function containsMainArtist(artists: TrackArtists): boolean {
  const artistName = artists.items[0]?.profile.name;
  return !!artists.items && !!artistName?.includes('Mariah Carey')
}

function isHolidayTrack(item: TrackContentItem): boolean {
  const track = item.itemV2.data;
  const albumUri = track.albumOfTrack.uri;
  return selectedHolidayAlbums.has(albumUri) &&
    !HOLIDAY_TRACK_EXCEPTIONS.some(exception =>
      exception.albumUri === albumUri && exception.trackNames.includes(track.name)
    );
}

export function getTrackCategories(item: TrackContentItem): TrackCategory[] {
  const categories: TrackCategory[] = []
  const track = item.itemV2.data;
  const artists = track.artists;

  if (containsMainArtist(artists)) {
    categories.push('L')
  }
  if (containsMainArtist(artists) && artists.items.length === 1) {
    categories.push('S')
  }
  if (artists.items.length > 1 && !containsMainArtist(artists)) {
    categories.push('F')
  }
  if (track.mediaType.includes('VIDEO')) {
    categories.push('V')
  }
  if (isHolidayTrack(item)) {
    categories.push('H')
  }

  return categories
}

export function calcPercentChange(prevChange: BigInt, newChange: BigInt): number {
  const prev = Number(prevChange);
  // Use absolute value of the base so a negative previous value doesn't flip the sign of a genuine gain
  return prev ? (Number(newChange) - prev) / Math.abs(prev) : 0

}

export function convertToAlbumList(map: Map<string, TrackData[]>): AlbumData[] {
  const arr: AlbumData[] = [];
  for (let [_, value] of map) {
    const duplicateIds = getDuplicateIds(value);
    const uniqueCounts = value.filter(item => !duplicateIds.has(item.trackDetails.uid));
    const playcount = uniqueCounts.reduce((sum, item) => sum + BigInt(item.dailyChanges.count), BigInt(0));
    const change = uniqueCounts.reduce((sum, item) => sum + BigInt(item.dailyChanges.change), BigInt(0));
    const prevChange = uniqueCounts.reduce((sum, item) => sum + BigInt(item.dailyChanges.prevChange ?? 0), BigInt(0));
    const percentChange = calcPercentChange(prevChange, change)
    const firstTrack = value[0];
    arr.push({
      albumDetails: {
        ...firstTrack?.trackDetails.itemV2.data.albumOfTrack,
        tracks: value.map(item => item.trackDetails.uid),
      },
      dailyChanges: {
        count: String(playcount),
        change: String(change),
        percentChange: String(percentChange)
      },
      uri: firstTrack?.trackDetails.itemV2.data.albumOfTrack.uri ?? ''
    })
  }
  return arr;
}

export function filterAlbums(map: Map<string, any[]>): Map<string, any[]> {
  const albumMap = new Map<string, any[]>();
  const selectedSet = new Set(SELECTED_ALBUMS);
  const selectedEpSet = new Set(SELECTED_EPS);

  for (let [key, value] of map) {
    if (selectedSet.has(key) && !selectedEpSet.has(key)) {
      albumMap.set(key, value);
    }
  }

  return albumMap;
}

export function filterEps(map: Map<string, any[]>): Map<string, any[]> {
  const epMap = new Map<string, any[]>();
  const selectedSet = new Set(SELECTED_EPS);

  for (let [key, value] of map) {
    if (selectedSet.has(key)) {
      epMap.set(key, value);
    }
  }

  return epMap;
}

export function getAlbumsFromTracks(currTrackMap: Map<string, TrackData>): Map<string, TrackData[]> {

  const albumMap = new Map<string, TrackData[]>();
  for (let [_, value] of currTrackMap) {
    const album = value.trackDetails.itemV2.data.albumOfTrack;
    albumMap.has(album.uri) ?
      albumMap.set(album.uri, sortTracksOnAlbum([...albumMap.get(album.uri)!, value])) :
      albumMap.set(album.uri, [value])
  }
  return albumMap
}

export function sortTracksOnAlbum(list: TrackData[]): any[] {
  return list.sort((a, b) => {
    const item1 = a.trackDetails.itemV2.data;
    const item2 = b.trackDetails.itemV2.data;
    return item1.discNumber - item2.discNumber || item1.trackNumber - item2.trackNumber
  })
}

export function calculateSum(arr: string[]): string {
  let total = BigInt(0);

  for (const num of arr) {
    total += BigInt(num);
  }

  return String(total);
}

export function calcRankDiff(currPos: number, prevPos: number | undefined): string {
  // Handle new entries entering the top 10
  if (prevPos === undefined || prevPos === null) {
    return 'NEW';
  }

  return `${prevPos - currPos}`;
}