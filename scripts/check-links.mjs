import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE_PATH, SITE_URL } from '../site.config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const base = BASE_PATH.replace(/\/$/, '');
const productionOrigin = new URL(SITE_URL).origin;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  }));
  return files.flat();
}

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

function outputCandidates(pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (!relative) return [path.join(dist, 'index.html')];
  if (pathname.endsWith('/')) {
    const withoutTrailingSlash = relative.replace(/\/$/, '');
    return [path.join(dist, relative, 'index.html'), path.join(dist, `${withoutTrailingSlash}.html`)];
  }
  if (path.extname(relative)) return [path.join(dist, relative)];
  return [path.join(dist, relative), path.join(dist, relative, 'index.html'), path.join(dist, `${relative}.html`)];
}

function publicUrlForHtml(file) {
  const relative = path.relative(dist, file).split(path.sep).join('/');
  if (relative === 'index.html') return `${productionOrigin}${base}/`;
  if (relative.endsWith('/index.html')) return `${productionOrigin}${base}/${relative.slice(0, -'index.html'.length)}`;
  return `${productionOrigin}${base}/${relative}`;
}

function normalizeInternal(raw, documentUrl) {
  const value = raw.replaceAll('&amp;', '&').trim();
  if (!value || value.startsWith('#') || /^(?:mailto:|tel:|data:|javascript:)/i.test(value)) return null;
  let url;
  try {
    url = new URL(value, documentUrl);
  } catch {
    return { error: `invalid URL: ${value}` };
  }
  if (url.origin !== productionOrigin) return null;
  if (url.pathname !== base && !url.pathname.startsWith(`${base}/`)) {
    return { error: `internal URL is missing base path: ${value}` };
  }
  const pathname = url.pathname.slice(base.length) || '/';
  return { pathname, value };
}

const htmlFiles = (await walk(dist)).filter((file) => file.endsWith('.html'));
const failures = [];
let checked = 0;

for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const documentUrl = publicUrlForHtml(file);
  const tags = [...html.matchAll(/<(?:a|link|script|img|source)\b[^>]*>/gi)].map((match) => match[0]);
  const attributes = tags.flatMap((tag) =>
    [...tag.matchAll(/\b(?:href|src)=(?:"([^"]+)"|'([^']+)')/gi)].map((match) => match[1] ?? match[2]),
  );
  for (const attribute of attributes) {
    const targets = attribute.includes(',') && /\s\d+(?:w|x)(?:,|$)/.test(attribute)
      ? attribute.split(',').map((item) => item.trim().split(/\s+/)[0])
      : [attribute];
    for (const raw of targets) {
      const normalized = normalizeInternal(raw, documentUrl);
      if (!normalized) continue;
      if ('error' in normalized) {
        failures.push(`${path.relative(root, file)}: ${normalized.error}`);
        continue;
      }
      checked += 1;
      const candidates = outputCandidates(normalized.pathname);
      if (!(await Promise.all(candidates.map(exists))).some(Boolean)) {
        failures.push(`${path.relative(root, file)}: ${normalized.value} -> no file (${candidates.map((candidate) => path.relative(root, candidate)).join(', ')})`);
      }
    }
  }
}

if (failures.length) {
  console.error(`Internal link check failed with ${failures.length} error(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(`Internal link check passed: ${checked} references across ${htmlFiles.length} HTML files.`);
