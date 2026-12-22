// Starts a real local Worker (workerd + D1 + R2) in a throw-away folder. The database is first created in the ORIGINAL
// Model Commons format with one private model, then migrated, to prove existing data survives.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';

const wrangler = path.resolve('node_modules/wrangler/bin/wrangler.js');
export const LEGACY = { id: '11111111-1111-4111-8111-111111111111', owner: 'cf-access:admin@example.test' };

export function makeStl(triangles = 4) {
  const b = Buffer.alloc(84 + 50 * triangles); b.writeUInt32LE(triangles, 80);
  const pts = [[0, 0, 0], [20, 0, 0], [0, 20, 0], [0, 0, 20]];
  [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]].slice(0, triangles).forEach((f, i) => f.forEach((v, j) => pts[v].forEach((n, k) => b.writeFloatLE(n, 84 + i * 50 + 12 + j * 12 + k * 4))));
  return b;
}

const freePort = () => new Promise((resolve) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

export async function startServer() {
  const dir = mkdtempSync(path.join(tmpdir(), 'tw3dp-'));
  const run = (...args) => execFileSync(process.execPath, [wrangler, ...args, '--local', '--persist-to', dir], { stdio: 'pipe', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
  const legacySql = ['0000_green_longshot', '0001_community', '0002_oauth_members'].map((f) => readFileSync(`migrations/${f}.sql`, 'utf8')).join(';\n').replaceAll('--> statement-breakpoint', '');
  writeFileSync(path.join(dir, 'legacy.sql'), `${legacySql};
    INSERT INTO models VALUES ('${LEGACY.id}','${LEGACY.owner}','sleepyshiba','舊版私人模型','從舊平台保留的模型','toys','CC BY-NC 4.0',1,1,'bookmark_single (2).3mf',9,'private/${LEGACY.owner}/${LEGACY.id}/model','ready',1000,1000);
    INSERT INTO creator_profiles VALUES ('${LEGACY.owner}','sleepyshiba','Sleepy Shiba','',1000,1000);`);
  writeFileSync(path.join(dir, 'legacy.bin'), 'old-bytes');
  run('d1', 'execute', 'model-commons-db', '--file', path.join(dir, 'legacy.sql'));
  run('d1', 'migrations', 'apply', 'model-commons-db');
  run('r2', 'object', 'put', `model-commons-files/private/${LEGACY.owner}/${LEGACY.id}/model`, '--file', path.join(dir, 'legacy.bin'));
  const port = await freePort();
  const child = spawn(process.execPath, [wrangler, 'dev', '--port', String(port), '--persist-to', dir, '--test-scheduled', '--var', 'DEV_LOGIN:1', '--var', 'ADMIN_EMAIL:admin@example.test', '--show-interactive-dev-session=false'], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1' } });
  let log = ''; child.stdout.on('data', (d) => { log += d; }); child.stderr.on('data', (d) => { log += d; });
  const origin = `http://localhost:${port}`;
  for (let i = 0; ; i += 1) {
    try { if ((await fetch(`${origin}/api/session`)).ok) break; } catch { /* not up yet */ }
    if (i > 60 || child.exitCode !== null) { child.kill(); throw new Error(`Worker did not start:\n${log}`); }
    await new Promise((r) => setTimeout(r, 500));
  }
  const stop = async () => {
    if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); else child.kill();
    await new Promise((r) => setTimeout(r, 500));
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* temp folder; the OS cleans it */ }
  };
  return { origin, stop, dir };
}

/** Small browser-like client that keeps the session cookie. */
export async function client(origin, email) {
  let cookie = '';
  const call = async (method, url, body, headers = {}) => {
    const raw = body instanceof Uint8Array;
    const res = await fetch(origin + url, { method, redirect: 'manual', body: raw ? body : body === undefined ? undefined : JSON.stringify(body),
      headers: { origin, ...(cookie ? { cookie } : {}), ...(body !== undefined && !raw ? { 'content-type': 'application/json' } : {}), ...headers } });
    const set = res.headers.getSetCookie().find((c) => c.startsWith('__Host-mc_session=')); if (set) cookie = set.split(';')[0];
    const buffer = Buffer.from(await res.arrayBuffer()); let json; try { json = JSON.parse(buffer); } catch { /* not JSON */ }
    return { status: res.status, headers: res.headers, buffer, json, text: buffer.toString() };
  };
  if (email) { const r = await call('POST', '/api/auth/dev', { email }); if (r.status !== 200) throw new Error(`login failed: ${r.text}`); }
  return { get: (u, h) => call('GET', u, undefined, h), post: (u, b = {}, h) => call('POST', u, b, h), put: (u, b, h) => call('PUT', u, b, h), patch: (u, b) => call('PATCH', u, b), del: (u, b) => call('DELETE', u, b) };
}
