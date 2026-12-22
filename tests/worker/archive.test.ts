import { zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { expect, test } from 'vitest';
import { inspectFile } from '../../worker/archive.ts';

const check = (name: string, b: Uint8Array) => inspectFile(name, b.length, async (o, l) => b.subarray(o, o + l));
const zip = (files: Record<string, string>, level: 0 | 9 = 0) => zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), { level });

test('accepts real archives', async () => {
  expect(await check('a.zip', zip({ 'parts/a.stl': 'x', 'readme.txt': 'hi' }))).toBeNull();
  expect(await check('a.3mf', zip({ '3D/3dmodel.model': '<model/>' }))).toBeNull();
  expect(await check('a.stl', strToU8('solid cube\nfacet normal 0 0 1\n'))).toBeNull();
});
test('refuses scripts, traversal, empty content, bombs and truncated archives', async () => {
  expect(await check('a.zip', zip({ 'a.stl': 'x', 'setup.EXE': 'x' }))).toContain('setup.EXE');
  expect(await check('a.zip', zip({ '../a.stl': 'x' }))).toContain('不安全');
  expect(await check('a.zip', zip({ 'photo.jpg': 'x' }))).toContain('沒有找到');
  expect(await check('a.3mf', zip({ 'other.xml': 'x' }))).toContain('沒有模型');
  expect(await check('a.zip', zip({ 'a.stl': 'x' }).subarray(0, 40))).toContain('不完整');
  expect(await check('a.zip', zip({ 'a.stl': '0'.repeat(60_000_000) }, 9))).toContain('過大');
});
