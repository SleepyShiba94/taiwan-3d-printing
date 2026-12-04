// Write guards for the scheduled data jobs: a broken upstream run must never replace good data with less.
import { readFile } from 'node:fs/promises';

/** Previous generated JSON, or `fallback` when the file does not exist yet. A file that exists but cannot be parsed is fatal. */
export async function readPrevious(file, fallback) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${file} exists but is not valid JSON (${err.message}); refusing to overwrite it`);
  }
}

/**
 * Throws when a new result looks like a broken run rather than a real change: zero rows where there were some,
 * or (with maxDrop) a drop larger than that fraction of the previous count.
 */
export function assertPlausibleCount(label, previous, next, { maxDrop = 1 } = {}) {
  if (previous > 0 && next === 0) throw new Error(`${label}: 0 rows (was ${previous}); keeping previous data`);
  if (previous > 0 && maxDrop < 1 && next < previous * (1 - maxDrop)) {
    throw new Error(`${label}: ${next} rows, down from ${previous} (more than ${Math.round(maxDrop * 100)}% drop); keeping previous data`);
  }
}
