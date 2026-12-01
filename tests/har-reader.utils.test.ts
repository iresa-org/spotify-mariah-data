import { describe, expect, it, vi } from 'vitest';
import { extractHarContent } from '../scripts/utils/har-reader.utils.ts';

function har(entries: unknown[]): string {
  return JSON.stringify({ log: { entries } });
}

describe('HAR reader', () => {
  it('extracts response text and parses JSON-mime content', () => {
    expect(extractHarContent(har([
      { response: { content: { mimeType: 'application/json', text: '{"ok":true}' } } },
      { response: { content: { mimeType: 'text/plain', text: 'plain' } } },
      { response: { content: {} } }
    ]))).toEqual([{ ok: true }, 'plain', undefined]);
  });

  it('keeps malformed JSON text and non-JSON entries as raw or empty content', () => {
    expect(extractHarContent(har([
      { response: { content: { mimeType: 'application/json', text: '{invalid' } } },
      {}
    ]))).toEqual(['{invalid', undefined]);
  });

  it('returns an empty list and logs invalid HAR data', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(extractHarContent('not-json')).toEqual([]);
    expect(extractHarContent(JSON.stringify({ log: { entries: {} } }))).toEqual([]);
    expect(error).toHaveBeenCalledTimes(2);
  });
});
