#!/usr/bin/env node
// Enriches Taiwan companies in our data with government registry facts (all `verified` by nature of the source):
//  - GCIS company basics (status, setup date, paid-in capital, district) and legal-entity directors (no personal names)
//  - 經濟部產業發展署 登記工廠名錄 (factories registered under the company's 統一編號, and other companies' factories at the same address)
//  - 經濟部 陸資來臺投資事業名錄 (approved PRC investment) and 僑外資、陸資來臺投資國內事業清冊 (approved foreign/PRC investment)
// Writes src/data/generated/registry.json. On any download failure: exits non-zero and leaves the file untouched.
// Exception: the factory list host (ida.gov.tw) refuses some overseas/datacenter IPs such as GitHub runners. Then the
// previous factory data is kept with its own `accessed` date (never re-dated) and the other sources still refresh.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
import { USER_AGENT, politeWait } from './lib/http.mjs';
import { parseCsv, parseCsvRows, taipeiToday } from './lib/courses.mjs';
import { buildCompanyRecord, parsePrcCsv, unzipFirst } from './lib/registry.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'src/data/generated/registry.json');
const GCIS = 'https://data.gcis.nat.gov.tw/od/data/api';
const API_BASIC = '5F64D864-61CB-4D0D-8AD9-492047CC1EA6';
const API_DIRECTORS = '4E5F7653-1B91-4DDC-99D5-468530FAE396';

export const SOURCES = {
  gcis: { url: 'https://data.gcis.nat.gov.tw/od/rule', title: '經濟部商工行政資料開放平臺（公司登記基本資料、董監事資料）', publisher: '經濟部商業發展署' },
  factories: { url: 'https://data.gov.tw/dataset/6569', title: '登記工廠名錄（工廠登記狀態為生產中）', publisher: '經濟部產業發展署' },
  prc: { url: 'https://data.gov.tw/dataset/18431', title: '陸資來臺投資事業名錄', publisher: '經濟部' },
  foreign: { url: 'https://data.gov.tw/dataset/7075', title: '僑外資、陸資來臺投資國內事業清冊', publisher: '經濟部' },
};

async function fetchBuffer(url, timeoutMs = 300_000) {
  await politeWait(new URL(url).host, 1000);
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}
const fetchText = async (url) => (await fetchBuffer(url)).toString('utf8');
const fetchJson = async (url) => JSON.parse(await fetchText(url));

/** Resolves a data.gov.tw dataset's current download URL (file ids change on every refresh). */
async function datasetDownloadUrl(id) {
  const meta = await fetchJson(`https://data.gov.tw/api/v2/rest/dataset/${id}`);
  const dist = meta?.result?.distribution?.find((d) => /csv|zip/i.test(d.resourceFormat ?? '')) ?? meta?.result?.distribution?.[0];
  if (!dist?.resourceDownloadUrl) throw new Error(`no download URL for dataset ${id}`);
  return { url: dist.resourceDownloadUrl, modified: meta.result.modifiedDate ?? null };
}

async function gcis(api, no) {
  const url = `${GCIS}/${api}?$format=json&$filter=Business_Accounting_NO%20eq%20${no}&$skip=0&$top=50`;
  const text = await fetchText(url);
  return text.trim() ? JSON.parse(text) : [];
}

/** Collects 8-digit 統一編號 from company facts (brands) and optional registry_id fields (vendors, printer brands). */
export function collectRegistryIds(datasets) {
  const ids = new Map();
  for (const { file, data } of datasets) {
    for (const entry of Array.isArray(data) ? data : []) {
      const no = entry?.company?.value?.registry_id ?? entry?.registry_id;
      if (typeof no === 'string' && /^\d{8}$/.test(no)) {
        if (!ids.has(no)) ids.set(no, []);
        ids.get(no).push(`${file}#${entry.id}`);
      }
    }
  }
  return ids;
}

/** Factory list: the dataset's CSV is an index of yearly ZIPs; take the newest. */
async function fetchFactories() {
  if (process.env.REGISTRY_SKIP_FACTORIES) throw new Error('skipped by REGISTRY_SKIP_FACTORIES'); // to test the fallback
  const factoryIndex = parseCsv((await fetchText((await datasetDownloadUrl(6569)).url)).replace(/^\uFEFF/, ''));
  const zipUrl = factoryIndex.map((r) => r['下載連結']).filter(Boolean).at(-1);
  if (!zipUrl) throw new Error('factory index has no download link');
  const zip = unzipFirst(await fetchBuffer(zipUrl));
  const rows = parseCsv(zip.data.toString('utf8'));
  if (rows.length < 50_000) throw new Error(`factory list suspiciously small (${rows.length})`);
  return { rows, version: zip.name.replace(/\.csv$/i, '') };
}

async function main() {
  const today = taipeiToday();
  const files = ['brands.yaml', 'vendors.yaml', 'printer-brands.yaml'];
  const datasets = [];
  for (const f of files) datasets.push({ file: f, data: YAML.parse(await readFile(path.join(root, 'src/data', f), 'utf8')) });
  const ids = collectRegistryIds(datasets);
  console.log(`${ids.size} Taiwan companies to check.`);

  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }

  let factoryData = null;
  try {
    factoryData = await fetchFactories();
  } catch (err) {
    if (!previous?.datasets?.factories) throw err;
    console.log(`::warning::factory list unavailable (${err.message}); keeping factory data from ${previous.datasets.factories.accessed ?? previous.accessed}.`);
  }

  const prcMeta = await datasetDownloadUrl(18431);
  const prc = parsePrcCsv(await fetchText(prcMeta.url), parseCsvRows);
  if (prc.length < 500) throw new Error(`PRC list suspiciously small (${prc.length})`);
  const foreignMeta = await datasetDownloadUrl(7075);
  const foreign = parseCsv(await fetchText(foreignMeta.url));
  if (foreign.length < 10_000) throw new Error(`foreign investment list suspiciously small (${foreign.length})`);
  const prcLatest = prc.map((r) => r[0].trim()).sort().at(-1);

  const companies = {};
  for (const [no, refs] of ids) {
    const [basic] = await gcis(API_BASIC, no);
    const directors = await gcis(API_DIRECTORS, no);
    const record = buildCompanyRecord({
      no,
      basic,
      directors,
      factories: factoryData?.rows ?? [],
      prcRows: prc.filter((r) => String(r[4]).trim() === no),
      foreignRows: foreign.filter((r) => r['統一編號'] === no),
    });
    if (!factoryData) {
      // Reuse the last successful factory match; a company new since then gets none rather than a guess.
      const old = previous.companies?.[no];
      record.factories = old?.factories ?? [];
      record.same_address_factories = old?.same_address_factories ?? [];
    }
    companies[no] = {
      ...record,
      used_by: refs,
    };
    console.log(`${no} ${companies[no].name ?? '(not found)'}: factories ${companies[no].factories.length}, same-address ${companies[no].same_address_factories.length}, PRC ${companies[no].prc_investment.length}, foreign ${companies[no].foreign_investment_approved ?? '-'}`);
  }

  const output = {
    accessed: today,
    datasets: {
      gcis: SOURCES.gcis,
      factories: factoryData
        ? { ...SOURCES.factories, version: factoryData.version, rows: factoryData.rows.length, accessed: today }
        : { ...previous.datasets.factories, accessed: previous.datasets.factories.accessed ?? previous.accessed },
      prc: { ...SOURCES.prc, coverage_until: prcLatest ? `${Number(prcLatest.slice(0, 3)) + 1911}-${prcLatest.slice(3, 5)}` : null, modified: prcMeta.modified },
      foreign: { ...SOURCES.foreign, modified: foreignMeta.modified },
    },
    companies,
  };

  const strip = (o) => JSON.stringify({ ...o, accessed: undefined });
  if (previous && strip(previous) === strip(output)) {
    console.log('No registry changes.');
    return;
  }
  await writeFile(OUT, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${path.relative(root, OUT)}.`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`fetch-registry failed: ${err.message}`);
    process.exit(1);
  });
}
