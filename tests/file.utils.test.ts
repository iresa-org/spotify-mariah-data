import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearFilesFromFolder,
  getLatestFile,
  getOldestFile,
  writeToFile
} from '../scripts/utils/file.utils.ts';

let tempDir: string;

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'spotify-utils-'));
});

afterEach(async () => {
  await rm(tempDir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe('file utilities', () => {
  it('finds the oldest and newest matching files', async () => {
    await writeFile(path.join(tempDir, '2026-06-01.json'), '{}');
    await writeFile(path.join(tempDir, '2026-06-03.json'), '{}');
    await writeFile(path.join(tempDir, 'notes.txt'), '');

    expect(await getLatestFile(tempDir, ['.json'])).toBe(path.join(tempDir, '2026-06-03.json'));
    expect(await getOldestFile(tempDir, ['.json'])).toBe(path.join(tempDir, '2026-06-01.json'));
    expect(await getLatestFile(tempDir, ['.csv'])).toBeNull();
    expect(await getOldestFile(tempDir)).toBe(path.join(tempDir, '2026-06-01.json'));
  });

  it('logs directory-read errors and returns null', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await getLatestFile(path.join(tempDir, 'missing'))).toBeNull();
    expect(await getOldestFile(path.join(tempDir, 'missing'))).toBeNull();
    expect(error).toHaveBeenCalledTimes(2);
  });

  it('writes file content when creating or replacing a file', async () => {
    const output = path.join(tempDir, 'output.json');
    await writeToFile(tempDir, 'output.json', '{"value":1}');
    await vi.waitFor(async () => {
      expect(await readFile(output, 'utf8')).toBe('{"value":1}');
    });

    await writeToFile(tempDir, 'output.json', '{"value":2}');
    await vi.waitFor(async () => {
      expect(await readFile(output, 'utf8')).toBe('{"value":2}');
    });
  });

  it('clears files except excluded names and leaves nested directories alone', async () => {
    const folder = path.join(tempDir, 'files');
    await mkdir(folder);
    await mkdir(path.join(folder, 'nested'));
    await writeFile(path.join(folder, 'keep.json'), '{}');
    await writeFile(path.join(folder, 'remove.txt'), '');
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await clearFilesFromFolder(folder, ['.json']);
    expect(await readdir(folder)).toEqual(['keep.json', 'nested']);
    await clearFilesFromFolder(folder);
    expect(await readdir(folder)).toEqual(['nested']);
  });

  it('logs clear errors without throwing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await clearFilesFromFolder(path.join(tempDir, 'missing'));
    expect(error).toHaveBeenCalledWith('Error clearing folder:', expect.any(Error));
  });
});
