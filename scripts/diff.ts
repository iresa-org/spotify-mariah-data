import { readFile } from "fs/promises";
import { getAllDailyTracks, type DailyCountOutput } from "./config/daily.config.ts";
import { getLatestFile, getOldestFile, writeToFile } from "./utils/file.utils.ts";
import { convertObjectToMap } from "./utils/map.utils.ts";

async function compareDailyChanges(latestFile: string, oldestFile: string): Promise<void> {
  // Read the contents of the latest and oldest files
  const latestDailyChangeContents = await readFile(latestFile, 'utf-8');
  const oldestDailyChangeContents = await readFile(oldestFile, 'utf-8');

  const latestData = JSON.parse(latestDailyChangeContents) as DailyCountOutput;
  const oldestData = JSON.parse(oldestDailyChangeContents) as DailyCountOutput;

  const latestTracks = getAllDailyTracks(latestData);
  const oldestTracks = getAllDailyTracks(oldestData);

  const oldestTrackMap = convertObjectToMap(oldestTracks.reduce((acc, track) => {
    acc[track.uid] = { count: track.count, change: track.change };
    return acc;
  }, {} as Record<string, { count: string; change: string }>));
  
  let hasChanges = false;
  const arr: string[] = []

  const addedTracks = latestTracks.filter(track => !oldestTrackMap.has(track.uid));
  addedTracks.forEach(track => {
    arr.push(track.uid);
    hasChanges = true;
  });

  console.log('New tracks:', arr);
  if (hasChanges) {
    const mergedUids = new Set((latestData.mergedTracks ?? []).map(track => track.uid));
    const tracks = [...oldestData.tracks, ...addedTracks.filter(track => !mergedUids.has(track.uid))];
    const mergedTracks = [...(oldestData.mergedTracks ?? []), ...addedTracks.filter(track => mergedUids.has(track.uid))];
    writeToFile(oldestFile, '', JSON.stringify({ ...oldestData, tracks, mergedTracks }));
  }
}

async function main() {
  console.log('Update records...');

  try {

    // Read the latest file from /daily directory
    const lastestDailyChangeFile = await getLatestFile('./daily', ['.json']);
    if (!lastestDailyChangeFile) {
      console.log('No latest daily changes. Skip');
      return;
    }
    console.log('Latest daily Change file:', lastestDailyChangeFile);

    // Read the latest file from /daily directory
    const oldestDailyChangeFile = await getOldestFile('./daily', ['.json']);
    if (!oldestDailyChangeFile) {
      console.log('No oldest daily changes. Skip');
      return;
    }
    console.log('Oldest daily Change file:', oldestDailyChangeFile);

    await compareDailyChanges(lastestDailyChangeFile, oldestDailyChangeFile);

  } catch (error) {
    console.error('Error writing file:', error);
  }
}

// Run the script
main();