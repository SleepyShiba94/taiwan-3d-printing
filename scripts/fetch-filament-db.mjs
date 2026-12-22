#!/usr/bin/env node
// Imports brands and product lines from the Open Filament Database (MIT, SimplyPrint and contributors): one archive download, no scraping.
// Writes src/data/generated/filament-db.json. src/data/brands.yaml always wins: hand-checked brands only gain their product lines here.
// Usage: node scripts/fetch-filament-db.mjs [--dir <local clone>]
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import YAML from 'yaml';
import { fetchWithRetry } from './lib/http.mjs';

const out = 'src/data/generated/filament-db.json'; const today = new Date().toISOString().slice(0, 10); const at = process.argv.indexOf('--dir');
let root = at > 0 ? process.argv[at + 1] : null;
if (!root) {
  const dir = '.cache/ofd'; await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/a.tgz`, Buffer.from(await (await fetchWithRetry('https://codeload.github.com/SimplyPrint/open-filament-database/tar.gz/refs/heads/main', { timeoutMs: 180_000 })).arrayBuffer()));
  execFileSync('tar', ['-xzf', 'a.tgz', '--strip-components=1'], { cwd: dir }); root = dir;
}
const json = async (p) => JSON.parse(await readFile(p, 'utf8').catch(() => 'null')); const dirs = async (p) => (await readdir(p, { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name);
// Series that belong to a brand we already list, and database ids that differ from ours.
const MERGE = { panchroma: 'polymaker', polylite: 'polymaker', polyflex: 'polymaker', polysonic: 'polymaker', polymide: 'polymaker', fiberon: 'polymaker', primaselect: 'primacreator', primavalue: 'primacreator', easyprint: 'primacreator', esun_3d: 'esun', '3d_prima_basic': '3d-prima', coex_3d: 'coex', ziro_3d: 'ziro', voxel_pla: 'voxelpla', rosa3d_filaments: 'rosa3d', smart_materials_3d: 'smart-materials-3d', smartprint: 'professional-lab', recyclingfabrik: 'recycling-fabrik', add_north: 'add-north' };
const SKIP = new Set(['hobby_lobby', 'insignia', 'make_market', 'rs_pro', 'ldo', 'patron_eg', 'inland', 'dremel', 'jessie', 'renkforce', 'amazonbasics']); // shop own-labels hardly reachable from Taiwan
const own = new Set(YAML.parse(await readFile('src/data/brands.yaml', 'utf8')).map((b) => b.id)); const previous = (await json(out)) ?? { brands: [], lines: {} };
const brands = new Map(); const lines = {};
for (const key of await dirs(join(root, 'data'))) {
  const info = await json(join(root, 'data', key, 'brand.json')); if (!info || SKIP.has(key)) continue; const id = MERGE[key] ?? key.replaceAll('_', '-'); const list = [];
  for (const material of await dirs(join(root, 'data', key))) for (const line of await dirs(join(root, 'data', key, material))) {
    const f = await json(join(root, 'data', key, material, line, 'filament.json')); if (!f || f.discontinued) continue; const colors = (await dirs(join(root, 'data', key, material, line))).length;
    const range = (a, b) => (a && b ? (a === b ? `${a}` : `${a}–${b}`) : undefined);
    list.push({ name: f.name.slice(0, 60), material, colors, nozzle: range(f.min_print_temperature, f.max_print_temperature), bed: range(f.min_bed_temperature, f.max_bed_temperature), density: f.density || undefined });
  }
  (lines[id] ??= []).push(...list);
  if (!own.has(id) && !brands.has(id) && !MERGE[key]?.match(/^(polymaker)$/)) { const site = [info.website].flat()[0]; brands.set(id, { id, name: id === 'primacreator' ? 'PrimaCreator' : info.name, website: site, origin: /^[A-Z]{2}$/.test(info.origin) ? info.origin : null, key }); }
}
for (const l of Object.values(lines)) l.sort((a, b) => a.material.localeCompare(b.material) || a.name.localeCompare(b.name));
const keep = [...brands.values()].filter((b) => /^https?:\/\//.test(b.website ?? '') && !/amazon\.com/.test(b.website) && (lines[b.id]?.length ?? 0) >= 3).sort((a, b) => a.name.localeCompare(b.name));
if (keep.length < previous.brands.length * 0.85) { console.error(`STOP: brands ${previous.brands.length} -> ${keep.length}`); process.exit(1); }
const ids = new Set([...own, ...keep.map((b) => b.id)]); for (const id of Object.keys(lines)) if (!ids.has(id) || !lines[id].length) delete lines[id];
if (at < 0) await rm('.cache/ofd', { recursive: true, force: true }); // thousands of small files that other tools would trip over
await writeFile(out, `${JSON.stringify({ updated: today, source: { url: 'https://github.com/SimplyPrint/open-filament-database', title: 'Open Filament Database', publisher: 'SimplyPrint 與社群貢獻者（MIT 授權）', accessed: today }, brands: keep, lines }).replaceAll('},{', '},\n{')}\n`);
const before = new Set(previous.brands.map((b) => b.id)); console.log(JSON.stringify({ own: own.size, added_from_db: keep.length, total: ids.size, lines: Object.values(lines).flat().length, new: keep.filter((b) => !before.has(b.id)).map((b) => b.id) }));
