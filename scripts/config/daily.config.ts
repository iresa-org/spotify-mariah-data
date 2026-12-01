import type { AlbumData } from "./album.config.ts";
import type { ArtistContentItem } from "./source.config.ts";
import type { BaseDailyChange, TrackData } from "./track.config.ts";

export interface PlayCountOutput {
  total: BaseDailyChange;
  lead: BaseDailyChange;
  solo: BaseDailyChange;
  featured: BaseDailyChange;
  holiday: BaseDailyChange;
  videos: BaseDailyChange;
}

export interface GetDailyResult {
  tracks: TrackData[];
  playCounts: PlayCountOutput,
  albums: AlbumData[];
  eps: AlbumData[];
  lastUpdate: string;
  artist: ArtistContentItem | null,
  monthlyListeners: BaseDailyChange,
  followers: BaseDailyChange,
  topTracks: { uid: string, diff: string }[]
}

export interface DailyTrackOutput {
  uid: string;
  count: string;
  change: string;
}

export interface DailyCountOutput {
  tracks: DailyTrackOutput[];
  mergedTracks?: DailyTrackOutput[];
  playCounts: PlayCountOutput,
  monthlyListeners: string,
  followers: string,
  albums: DailyAlbumOutput[];
  eps: DailyAlbumOutput[];
  topTracks: {
    uid: string;
  }[]
}

export function splitDailyTracks(tracks: TrackData[]): Pick<DailyCountOutput, "tracks" | "mergedTracks"> {
  const countedTracks: DailyTrackOutput[] = [];
  const mergedTracks: DailyTrackOutput[] = [];

  tracks.forEach(track => {
    const output = {
      uid: track.trackDetails.uid,
      count: track.dailyChanges.count,
      change: track.dailyChanges.change
    };
    (track.countMerged ? mergedTracks : countedTracks).push(output);
  });

  return { tracks: countedTracks, mergedTracks };
}

export function getAllDailyTracks(output: Pick<DailyCountOutput, "tracks" | "mergedTracks">): DailyTrackOutput[] {
  return [...output.tracks, ...(output.mergedTracks ?? [])];
}

export type DailyAlbumOutput = Pick<AlbumData, "dailyChanges" | "uri"> & {
  albumDetails: Pick<AlbumData["albumDetails"], "tracks">;
};