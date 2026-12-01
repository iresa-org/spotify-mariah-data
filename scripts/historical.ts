import { promises as fs } from 'fs';
import * as path from 'path';
import { getLatestFile, writeToFile } from './utils/file.utils.ts';

interface DailySnapshot {
  tracks: { uid: string; change: string }[];
  monthlyListeners: string;
  followers: string;
}

type DateHistory = Record<string, string>;
const HISTORY_DAYS_TO_KEEP = 90;

function keepLatestEntries(history: DateHistory, numberOfDays: number): DateHistory {
  return Object.fromEntries(
    Object.entries(history)
      .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
      .slice(0, numberOfDays)
  );
}

async function getLatestDailySnapshot(): Promise<{ date: string; snapshot: DailySnapshot }> {
  const latestFile = await getLatestFile('./daily', ['.json']);

  if (!latestFile) {
    throw new Error('No daily snapshot found in ./daily');
  }

  const date = path.basename(latestFile, '.json');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Latest daily snapshot has an invalid filename: ${latestFile}`);
  }

  const content = await fs.readFile(latestFile, 'utf-8');
  return {
    date,
    snapshot: JSON.parse(content) as DailySnapshot
  };
}

async function main() {
  console.log('Update historical data...');

  try {
    const [{ date, snapshot }, tracksContent, monthlyListenersContent, followersContent] = await Promise.all([
      getLatestDailySnapshot(),
      fs.readFile('./historical/tracks.json', 'utf-8'),
      fs.readFile('./historical/monthlyListeners.json', 'utf-8'),
      fs.readFile('./historical/followers.json', 'utf-8')
    ]);

    const trackHistory = JSON.parse(tracksContent) as Record<string, DateHistory>;
    const monthlyListenersHistory = JSON.parse(monthlyListenersContent) as DateHistory;
    const followersHistory = JSON.parse(followersContent) as DateHistory;

    for (const [uid, history] of Object.entries(trackHistory)) {
      trackHistory[uid] = keepLatestEntries(history, HISTORY_DAYS_TO_KEEP);
    }

    for (const track of snapshot.tracks) {
      trackHistory[track.uid] = keepLatestEntries({
        ...(trackHistory[track.uid] ?? {}),
        [date]: track.change
      }, HISTORY_DAYS_TO_KEEP);
    }

    monthlyListenersHistory[date] = snapshot.monthlyListeners;
    followersHistory[date] = snapshot.followers;

    writeToFile('./historical', 'tracks.json', JSON.stringify(trackHistory));
    writeToFile('./historical', 'monthlyListeners.json', JSON.stringify(keepLatestEntries(monthlyListenersHistory, HISTORY_DAYS_TO_KEEP)));
    writeToFile('./historical', 'followers.json', JSON.stringify(keepLatestEntries(followersHistory, HISTORY_DAYS_TO_KEEP)));
  } catch (error) {
    console.error('Error writing file:', error);
  }
}

main();
