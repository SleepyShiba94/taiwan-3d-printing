import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { assertPlausibleCount, readPrevious } from '../../scripts/lib/guards.mjs';

describe('data job write guards', () => {
  it('returns the fallback only when the file is missing', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'guards-'));
    expect(await readPrevious(path.join(dir, 'none.json'), [])).toEqual([]);
    await writeFile(path.join(dir, 'ok.json'), '[1,2]');
    expect(await readPrevious(path.join(dir, 'ok.json'), [])).toEqual([1, 2]);
    await writeFile(path.join(dir, 'bad.json'), '[1,');
    await expect(readPrevious(path.join(dir, 'bad.json'), [])).rejects.toThrow(/refusing to overwrite/);
  });

  it('rejects an empty result after a non-empty one, and large drops when asked', () => {
    expect(() => assertPlausibleCount('x', 12, 0)).toThrow(/0 rows/);
    expect(() => assertPlausibleCount('x', 0, 0)).not.toThrow();
    expect(() => assertPlausibleCount('x', 12, 3)).not.toThrow();
    expect(() => assertPlausibleCount('ncc', 80, 50, { maxDrop: 0.2 })).toThrow(/drop/);
    expect(() => assertPlausibleCount('ncc', 80, 70, { maxDrop: 0.2 })).not.toThrow();
  });
});
