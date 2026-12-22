#!/usr/bin/env node
// Backup and restore of the model platform: D1 database (members, models, comments…) + R2 files.
//   node scripts/backup.mjs                         local data -> backups/<time>/
//   node scripts/backup.mjs --remote                live data (needs wrangler login and wrangler.production.jsonc; read-only)
//   node scripts/backup.mjs verify  <folder>        checks every checksum
//   node scripts/backup.mjs restore <folder>        into an EMPTY database; add --remote --yes for the live one
// Files already saved by the previous backup are reused, so repeated backups only download what is new.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wrangler = path.join(root, 'node_modules/wrangler/bin/wrangler.js');
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const opt = (f, d) => (has(f) ? args[args.indexOf(f) + 1] : d);
const command = ['verify', 'restore'].includes(args[0]) ? args[0] : 'backup';
const remote = has('--remote');
const config = path.resolve(opt('--config', path.join(root, remote ? 'wrangler.production.jsonc' : 'wrangler.jsonc')));
const DB = 'model-commons-db'; const BUCKET = 'model-commons-files';
const where = remote ? '--remote' : '--local';
const run = async (...a) => (await promisify(execFile)(process.execPath, [wrangler, ...a, where, '-c', config], { maxBuffer: 1 << 28, env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' } })).stdout;
const sql = async (q) => JSON.parse(await run('d1', 'execute', DB, '--json', '--command', q))[0].results;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const COUNTED = ['models', 'creator_profiles', 'model_files', 'model_images', 'model_makes', 'model_comments', 'model_favorites', 'model_ratings', 'filament_reviews'];
// Works on the original Model Commons database too, so a backup can be made before V2's tables are added.
const existing = async () => new Set((await sql("SELECT name FROM sqlite_master WHERE type = 'table'")).map((t) => t.name));
const counts = async (tables) => (await sql(`SELECT ${COUNTED.filter((t) => tables.has(t)).map((t) => `(SELECT COUNT(*) FROM ${t}) AS ${t}`).join(', ')}`))[0];
async function pool(items, size, fn) { let i = 0; await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) await fn(items[i++]); })); }
async function retry(fn, times = 3) { for (let i = 1; ; i += 1) { try { return await fn(); } catch (e) { if (i >= times) throw e; await new Promise((r) => setTimeout(r, 1000 * i)); } } }
const fileFor = (key) => `files/${sha(key).slice(0, 32)}`; // R2 keys contain characters Windows does not allow

async function backup() {
  const base = path.resolve(opt('--dir', path.join(root, 'backups')));
  const previous = (await readdir(base).catch(() => [])).filter((d) => /^\d{8}-\d{6}-(local|remote)$/.test(d) && d.endsWith(remote ? 'remote' : 'local')).sort().at(-1);
  const old = previous ? JSON.parse(await readFile(path.join(base, previous, 'manifest.json'), 'utf8').catch(() => '{"files":[]}')) : { files: [] };
  const folder = path.join(base, `${new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)}-${remote ? 'remote' : 'local'}`);
  await mkdir(path.join(folder, 'files'), { recursive: true });
  await run('d1', 'export', DB, '--output', path.join(folder, 'database.sql'), '-y');
  const tables = await existing();
  const keys = await sql(["SELECT storage_key AS key, status = 'ready' AS needed FROM models", tables.has('model_files') && 'SELECT storage_key, uploaded FROM model_files',
    tables.has('model_images') && 'SELECT storage_key, 1 FROM model_images', tables.has('model_makes') && "SELECT image_key, 1 FROM model_makes WHERE image_key != ''"].filter(Boolean).join(' UNION ALL '));
  const files = []; const missing = []; let reused = 0;
  await pool(keys, remote ? 4 : 2, async ({ key, needed }) => {
    const target = path.join(folder, fileFor(key)); const before = old.files.find((f) => f.key === key);
    try {
      if (before) { await copyFile(path.join(base, previous, before.file), target); reused += 1; } else await retry(() => run('r2', 'object', 'get', `${BUCKET}/${key}`, '--file', target));
      const bytes = await readFile(target); const hash = sha(bytes);
      if (before && before.sha256 !== hash) throw new Error('previous copy is damaged');
      files.push({ key, file: fileFor(key), size: bytes.length, sha256: hash });
    } catch (e) { await rm(target, { force: true }); if (needed) missing.push({ key, error: String(e.message).split('\n')[0].slice(0, 160) }); }
  });
  const manifest = { created: new Date().toISOString(), source: remote ? 'remote' : 'local', counts: await counts(tables), database_sha256: sha(await readFile(path.join(folder, 'database.sql'))), files, missing };
  await writeFile(path.join(folder, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Backup: ${folder}\n${JSON.stringify(manifest.counts)}\n${files.length} files (${reused} reused), ${missing.length} missing`);
  if (missing.length) { missing.forEach((m) => console.error(`MISSING ${m.key}: ${m.error}`)); process.exitCode = 1; }
}

async function verify(folder) {
  const m = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8')); let bad = 0;
  if (sha(await readFile(path.join(folder, 'database.sql'))) !== m.database_sha256) { bad += 1; console.error('DAMAGED database.sql'); }
  for (const f of m.files) if (sha(await readFile(path.join(folder, f.file)).catch(() => Buffer.alloc(0))) !== f.sha256) { bad += 1; console.error(`DAMAGED ${f.key}`); }
  console.log(`${m.files.length + 1} files checked, ${bad} damaged`); if (bad) throw new Error('Backup is damaged; use an older one.');
  return m;
}

async function restore(folder) {
  if (remote && !has('--yes')) throw new Error('Restoring the LIVE database needs --yes.');
  const m = await verify(folder);
  const tables = await sql("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'");
  if (tables.length) throw new Error(`Target database is not empty (${tables.length} tables). Create a new D1 database and restore into that, so nothing is overwritten.`);
  await stat(path.join(folder, 'database.sql'));
  // Files first (repeatable), database last: an interrupted restore leaves the database empty and can simply be run again.
  await pool(m.files, remote ? 4 : 1, (f) => retry(() => run('r2', 'object', 'put', `${BUCKET}/${f.key}`, '--file', path.join(folder, f.file))));
  await run('d1', 'execute', DB, '--file', path.join(folder, 'database.sql'), '-y');
  const now = await counts(await existing()); const same = JSON.stringify(now) === JSON.stringify(m.counts);
  console.log(`Restored ${m.files.length} files. Rows ${same ? 'match' : 'DIFFER'}: ${JSON.stringify(now)}`); if (!same) process.exitCode = 1;
}

try {
  if (command === 'backup') await backup(); else await (command === 'verify' ? verify : restore)(path.resolve(args[1] ?? ''));
} catch (e) { console.error(`${command} failed: ${e.stderr || e.message}`); process.exitCode = 1; }
