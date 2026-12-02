import { appendFile, readFile } from 'fs/promises';
import { getLatestFile } from './utils/file.utils.ts';
import { fetchMonthlyListeners } from './utils/monthly-listeners.utils.ts';

const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const EXIT_DELAY_MS = 10 * 60 * 1000;
const MAX_FETCH_ATTEMPTS = 5;
const FETCH_RETRY_DELAY_MS = 30 * 1000;

async function getLatestRecordedListeners(): Promise<number> {
  const dailyPath = await getLatestFile('./daily', ['.json']);
  if (!dailyPath) {
    throw new Error('No daily data file was found');
  }

  const dailyData = JSON.parse(await readFile(dailyPath, 'utf8')) as { monthlyListeners?: string };
  const monthlyListeners = Number(dailyData.monthlyListeners);
  if (!Number.isFinite(monthlyListeners)) {
    throw new Error(`Invalid monthlyListeners in ${dailyPath}`);
  }
  return monthlyListeners;
}

async function fetchMonthlyListenersWithRetry(): Promise<{ monthlyListeners: number; attempts: number }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_FETCH_ATTEMPTS; attempt++) {
    try {
      return {
        monthlyListeners: await fetchMonthlyListeners(),
        attempts: attempt
      };
    } catch (error) {
      lastError = error;
      console.error(`Fetch attempt ${attempt}/${MAX_FETCH_ATTEMPTS} failed:`, error);
      if (attempt < MAX_FETCH_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, FETCH_RETRY_DELAY_MS));
      }
    }
  }
  throw new Error(`Failed to fetch monthly listeners after ${MAX_FETCH_ATTEMPTS} attempts: ${lastError}`);
}

async function checkOnce(previousListeners: number): Promise<{ changed: boolean; attempts: number }> {
  const { monthlyListeners: currentListeners, attempts } = await fetchMonthlyListenersWithRetry();

  console.log(`Monthly listeners: ${currentListeners} (previously ${previousListeners})`);
  if (currentListeners === previousListeners) {
    return { changed: false, attempts };
  }

  const change = currentListeners - previousListeners;
  console.log(`Monthly listeners changed by ${change >= 0 ? '+' : ''}${change.toLocaleString()}.`);
  return { changed: true, attempts };
}

async function main() {
  const previousListeners = await getLatestRecordedListeners();

  try {
    while (true) {
      const result = await checkOnce(previousListeners);
      if (result.changed) {
        if (process.env.GITHUB_OUTPUT) {
          await appendFile(process.env.GITHUB_OUTPUT, 'changed=true\n');
        }
        if (result.attempts > 1) {
          console.log(`Monthly listener change detected after ${result.attempts} attempts. Exiting in ${EXIT_DELAY_MS / 60000} minutes.`);
          await new Promise((resolve) => setTimeout(resolve, EXIT_DELAY_MS));
        } else {
          console.log('Monthly listener change detected on the first attempt. Exiting without delay.');
        }
        return;
      }

      console.log(`Next monthly listener check in ${CHECK_INTERVAL_MS / 60000} minutes.`);
      await new Promise((resolve) => setTimeout(resolve, CHECK_INTERVAL_MS));
    }
  } catch (error) {
    console.error('Monthly listener check failed:', error);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('Monthly listener monitor stopped:', error);
  process.exitCode = 1;
});