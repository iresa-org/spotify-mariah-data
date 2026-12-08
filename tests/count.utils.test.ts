import { describe, expect, it } from 'vitest';
import {
  addNumbers,
  calcDailyChanges,
  calcPercentChange,
  calcRankDiff,
  calculateSum,
  convertToAlbumList,
  filterAlbums,
  filterEps,
  getAlbumsFromTracks,
  getDuplicateIds,
  getHighestPlaycount,
  getTotalStreams,
  getTrackCategories,
  isBiggerNumber,
  sortTracksOnAlbum,
  subtractNumbers
} from '../scripts/utils/count.utils.ts';
import type { TrackContentItem } from '../scripts/config/source.config.ts';
import type { TrackData } from '../scripts/config/track.config.ts';

const holidayAlbum = 'spotify:album:6aouVhqJ9SkEUS2gAR0xBS';
const albumUri = 'spotify:album:0O4U8aVbBcWrq38ax0T6AO';

function track(
  uid: string,
  count: string,
  change: string,
  options: {
    prevChange?: string;
    album?: string;
    name?: string;
    artists?: string[];
    mediaType?: string;
    disc?: number;
    trackNumber?: number;
  } = {}
): TrackData {
  const content: TrackContentItem = {
    uid,
    itemV2: {
      data: {
        name: options.name ?? uid,
        playcount: count,
        artists: { items: (options.artists ?? ['Mariah Carey']).map(name => ({ profile: { name } })) },
        mediaType: options.mediaType ?? 'AUDIO',
        albumOfTrack: { name: 'Test album', uri: options.album ?? albumUri },
        discNumber: options.disc ?? 1,
        trackNumber: options.trackNumber ?? 1
      }
    }
  };
  return {
    trackDetails: content,
    dailyChanges: { count, change, prevChange: options.prevChange ?? '0' },
    categories: []
  };
}

describe('count utilities', () => {
  it('compares, adds, subtracts, and sums numeric strings', () => {
    expect(isBiggerNumber('21', '20')).toBe(true);
    expect(isBiggerNumber('3', 3)).toBe(false);
    expect(addNumbers('9007199254740993', '7')).toBe(9007199254741000n);
    expect(subtractNumbers('3', '8')).toBe(5n);
    expect(calculateSum(['9007199254740993', '7'])).toBe('9007199254741000');
  });

  it('finds duplicate track IDs for matching nonzero counts and changes', () => {
    expect(getDuplicateIds([
      track('first', '100', '5'),
      track('duplicate', '100', '5'),
      track('independent', '50', '3')
    ])).toEqual(new Set(['duplicate']));
    expect(getDuplicateIds([track('zero-a', '0', '0'), track('zero-b', '0', '0')])).toEqual(new Set());
  });

  it('excludes duplicate plays when converting tracks into album totals', () => {
    const first = track('first', '100', '5', { prevChange: '4' });
    const duplicate = track('duplicate', '100', '5', { prevChange: '4' });
    const independent = track('independent', '50', '3', { prevChange: '2' });
    expect(convertToAlbumList(new Map([[albumUri, [first, duplicate, independent]]]))).toEqual([
      {
        albumDetails: { name: 'Test album', uri: albumUri, tracks: ['first', 'duplicate', 'independent'] },
        dailyChanges: { count: '150', change: '8', percentChange: String(2 / 6) },
        uri: albumUri
      }
    ]);
    expect(convertToAlbumList(new Map())).toEqual([]);
  });

  it('calculates daily changes and stream totals with or without prior values', () => {
    const source = track('one', '125', '0').trackDetails;
    expect(getHighestPlaycount('90', '125', undefined)).toBe('125');
    expect(calcDailyChanges(source, new Map())).toEqual({
      count: '125',
      change: '0',
      prevChange: '0',
      percentChange: '0'
    });
    expect(calcDailyChanges(source, new Map([['one', { count: '100', change: '10' }]]))).toEqual({
      count: '125',
      change: '25',
      prevChange: '10',
      percentChange: '1.5'
    });
    expect(calcDailyChanges(
      track('one', '90', '0').trackDetails,
      new Map([['one', { count: '100', change: '10' }]])
    )).toEqual({
      count: '100',
      change: '0',
      prevChange: '10',
      percentChange: '-1'
    });
    expect(getTotalStreams([track('a', '12', '0'), track('b', '8', '0')])).toEqual({
      count: '20',
      change: '0',
      percentChange: '0'
    });
    expect(getTotalStreams([track('a', '12', '0')], { count: '10', change: '5' })).toEqual({
      count: '12',
      change: '2',
      percentChange: '-0.6'
    });
    expect(calcPercentChange(-10n, 5n)).toBe(1.5);
  });

  it('categorizes main artist, solo, featured, video, and holiday tracks', () => {
    expect(getTrackCategories(track('solo', '1', '1', {
      album: holidayAlbum,
      mediaType: 'VIDEO'
    }).trackDetails)).toEqual(['L', 'S', 'V', 'H']);
    expect(getTrackCategories(track('feature', '1', '1', {
      artists: ['Guest One', 'Guest Two']
    }).trackDetails)).toEqual(['F']);
    expect(getTrackCategories(track('guest', '1', '1', {
      artists: ['Guest One']
    }).trackDetails)).toEqual([]);
    expect(getTrackCategories(track('exception', '1', '1', {
      album: holidayAlbum,
      name: 'Hero - Live at The Cathedral of St. John The Divine (Remastered 2024)'
    }).trackDetails)).toEqual(['L', 'S']);
  });

  it('filters albums and EPs, groups tracks, and sorts by disc and track', () => {
    const selectedAlbum = track('album-track', '1', '0');
    const epUri = 'spotify:album:3vmNlLcRS8xJcB5RQuMNxe';
    const selectedEp = track('ep-track', '1', '0', { album: epUri });
    const candidates = new Map([
      [albumUri, [selectedAlbum]],
      [epUri, [selectedEp]],
      ['unselected', []]
    ]);

    expect([...filterAlbums(candidates).keys()]).toEqual([albumUri]);
    expect([...filterEps(candidates).keys()]).toEqual([epUri]);
    expect(getAlbumsFromTracks(new Map([['a', selectedAlbum], ['b', selectedEp]])).size).toBe(2);
    expect(getAlbumsFromTracks(new Map()).size).toBe(0);

    const unordered = [
      track('second-disc', '1', '0', { disc: 2 }),
      track('second-track', '1', '0', { trackNumber: 2 }),
      track('first-track', '1', '0')
    ];
    expect(sortTracksOnAlbum(unordered).map(item => item.trackDetails.uid))
      .toEqual(['first-track', 'second-track', 'second-disc']);
  });

  it('calculates rank changes and marks entries without a previous rank', () => {
    expect(calcRankDiff(2, 5)).toBe('3');
    expect(calcRankDiff(2, undefined)).toBe('NEW');
  });
});
