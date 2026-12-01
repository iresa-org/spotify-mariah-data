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
  getTotalStreams,
  getTrackCategories,
  isBiggerNumber,
  sortTracksOnAlbum,
  subtractNumbers
} from '../scripts/utils/count.utils.ts';
import type { TrackContentItem } from '../scripts/config/source.config.ts';
import type { TrackData } from '../scripts/config/track.config.ts';
import { getAllDailyTracks, splitDailyTracks } from '../scripts/config/daily.config.ts';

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
  it('compares and adds or subtracts large numeric strings', () => {
    expect(isBiggerNumber('21', '20')).toBe(true);
    expect(isBiggerNumber('3', 3)).toBe(false);
    expect(addNumbers('9007199254740993', '7')).toBe(9007199254741000n);
    expect(subtractNumbers('8', '3')).toBe(-5n);
    expect(calculateSum(['9007199254740993', '7'])).toBe('9007199254741000');
  });

  it('finds duplicate changes and totals only non-duplicate tracks in albums', () => {
    const first = track('first', '100', '5', { prevChange: '4' });
    const duplicate = track('duplicate', '100', '5', { prevChange: '4' });
    const independent = track('independent', '50', '3', { prevChange: '2' });
    const duplicateIds = getDuplicateIds([first, duplicate, independent]);
    expect(duplicateIds).toEqual(new Set(['duplicate']));

    expect(convertToAlbumList(new Map([[albumUri, [first, duplicate, independent]]]))).toEqual([
      {
        albumDetails: { name: 'Test album', uri: albumUri, tracks: ['first', 'duplicate', 'independent'] },
        dailyChanges: { count: '150', change: '8', percentChange: '0.3333333333333333' },
        uri: albumUri
      }
    ]);

    const { tracks, mergedTracks } = splitDailyTracks([
      first,
      { ...duplicate, countMerged: duplicateIds.has(duplicate.trackDetails.uid) },
      independent
    ]);
    expect(tracks.map(item => item.uid)).toEqual(['first', 'independent']);
    expect(mergedTracks?.map(item => item.uid)).toEqual(['duplicate']);
    expect(tracks.reduce((sum, item) => sum + BigInt(item.change), 0n)).toBe(8n);
    expect(getAllDailyTracks({ tracks, mergedTracks: mergedTracks ?? [] })).toHaveLength(3);
  });

  it('calculates daily changes and stream totals with and without a previous value', () => {
    const source = track('one', '125', '0').trackDetails;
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

  it('categorizes solo, featured, video, holiday, and holiday-exception tracks', () => {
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

  it('filters albums and EPs, groups tracks, and sorts by disc and track number', () => {
    const album = track('album-track', '1', '0', { trackNumber: 2 });
    const ep = track('ep-track', '1', '0', { album: 'spotify:album:3vmNlLcRS8xJcB5RQuMNxe' });
    const unordered = [
      track('second-disc', '1', '0', { disc: 2 }),
      track('second-track', '1', '0', { trackNumber: 2 }),
      track('first-track', '1', '0')
    ];

    expect([...filterAlbums(new Map([
      [albumUri, [album]],
      ['spotify:album:3vmNlLcRS8xJcB5RQuMNxe', [ep]],
      ['unselected', []]
    ])).keys()]).toEqual([albumUri]);
    expect([...filterEps(new Map([
      [albumUri, [album]],
      ['spotify:album:3vmNlLcRS8xJcB5RQuMNxe', [ep]],
      ['unselected', []]
    ])).keys()]).toEqual(['spotify:album:3vmNlLcRS8xJcB5RQuMNxe']);
    expect(getAlbumsFromTracks(new Map([['a', album], ['b', ep]])).size).toBe(2);
    expect(sortTracksOnAlbum(unordered).map(item => item.trackDetails.uid)).toEqual([
      'first-track',
      'second-track',
      'second-disc'
    ]);
  });

  it('calculates rank differences and marks new entries', () => {
    expect(calcRankDiff(2, 5)).toBe('3');
    expect(calcRankDiff(2, undefined)).toBe('NEW');
    expect(calcRankDiff(2, null)).toBe('NEW');
  });
});
