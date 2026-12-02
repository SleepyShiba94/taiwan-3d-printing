// Pure helpers for Taiwan government registry enrichment (GCIS company data, factory list, investment lists).
import { inflateRawSync } from 'node:zlib';

/** Extracts the first file of a ZIP archive (stored or deflated). Enough for the government's single-CSV zips. */
export function unzipFirst(buffer) {
  const buf = Buffer.from(buffer);
  // Find the end-of-central-directory record, then the first central directory entry.
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip archive');
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (buf.readUInt32LE(cdOffset) !== 0x02014b50) throw new Error('bad zip central directory');
  const method = buf.readUInt16LE(cdOffset + 10);
  const compressedSize = buf.readUInt32LE(cdOffset + 20);
  const nameLen = buf.readUInt16LE(cdOffset + 28);
  const localOffset = buf.readUInt32LE(cdOffset + 42);
  const name = buf.toString('utf8', cdOffset + 46, cdOffset + 46 + nameLen);
  const lNameLen = buf.readUInt16LE(localOffset + 26);
  const lExtraLen = buf.readUInt16LE(localOffset + 28);
  const start = localOffset + 30 + lNameLen + lExtraLen;
  const data = buf.subarray(start, start + compressedSize);
  if (method === 0) return { name, data: Buffer.from(data) };
  if (method === 8) return { name, data: inflateRawSync(data) };
  throw new Error(`unsupported zip method ${method}`);
}

/** ROC/Gregorian date strings → ISO. '0690411' → 1980-04-11, '20090702' → 2009-07-02, '11509' (YYYMM) → 2026-09. */
export function rocToIso(raw) {
  const s = String(raw ?? '').trim();
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  if (/^\d{7}$/.test(s)) return `${Number(s.slice(0, 3)) + 1911}-${s.slice(3, 5)}-${s.slice(5, 7)}`;
  if (/^\d{5}$/.test(s)) return `${Number(s.slice(0, 3)) + 1911}-${s.slice(3, 5)}`;
  return null;
}

const FULLWIDTH = '０１２３４５６７８９';
const CN_DIGITS = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };

/**
 * Reduces a Taiwanese address to a comparable key "<city+district>|<road+section>|<number>",
 * ignoring 里/鄰 and floors (巷/弄/之 numbers are kept, so neighbouring buildings do not match). Returns null when no road+number can be found.
 */
export function addressKey(raw) {
  let a = String(raw ?? '').replace(/\s+/g, '').replace(/台/g, '臺');
  a = a.replace(/[０-９]/g, (d) => String(FULLWIDTH.indexOf(d)));
  a = a.replace(/([一二三四五六七八九十])段/g, (_, d) => `${CN_DIGITS[d]}段`);
  const area = a.match(/^(.{2,3}?[市縣])(.{1,4}?[區鄉鎮市])(?![區鄉鎮市])/);
  if (!area) return null;
  const rest = a.slice(area[0].length).replace(/^[^\d路街道]*?[里村]/, '').replace(/^\d+鄰/, '');
  const m = rest.match(/^(.+?(?:路|街|大道)(?:\d+段)?)((?:\d+巷)?(?:\d+弄)?\d+(?:之\d+)?)號/);
  if (!m) return null;
  return `${area[1]}${area[2]}|${m[1]}|${m[2]}`;
}

/** District part of an address ("桃園市龜山區"), for display without street-level detail. */
export function districtOf(raw) {
  const a = String(raw ?? '').replace(/\s+/g, '').replace(/台/g, '臺');
  const m = a.match(/^(.{2,3}?[市縣])(.{1,4}?[區鄉鎮市])(?![區鄉鎮市])/);
  return m ? m[1] + m[2] : null;
}

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/、\s*$/, '');
const splitList = (s) => [...new Set(clean(s).split('、').map((x) => x.trim()).filter(Boolean))];

/** Factory CSV row → compact public record (no responsible-person name). */
export function toFactory(row) {
  return {
    name: clean(row['工廠名稱']),
    registration_no: clean(row['工廠登記編號']),
    district: districtOf(row['工廠地址']),
    industries: splitList(row['產業類別']),
    products: splitList(row['主要產品']),
  };
}

/**
 * Parses the 陸資來臺投資事業名錄 CSV positionally. Its header line has unbalanced quotes, so it is skipped.
 * Returns arrays: [核准月年, 陸資投資人名稱, 投資型態, 國內被投資事業名稱, 統一編號, 地址, 投資金額, 行業分類, 備註].
 */
export function parsePrcCsv(text, parseRows) {
  const body = String(text).replace(/^﻿/, '');
  return parseRows(body.slice(body.indexOf('\n') + 1)).filter((r) => /^\d{5}$/.test(String(r[0] ?? '').trim()));
}

/** Builds the per-company registry record from already-fetched inputs. Only legal-entity directors are kept. */
export function buildCompanyRecord({ no, basic, directors, factories, prcRows, foreignRows }) {
  const companyKey = basic ? addressKey(basic.Company_Location) : null;
  const own = factories.filter((f) => clean(f['統一編號']) === no);
  const sameAddress = companyKey
    ? factories.filter((f) => clean(f['統一編號']) !== no && addressKey(f['工廠地址']) === companyKey)
    : [];
  return {
    registry_id: no,
    name: basic?.Company_Name ?? null,
    status: basic?.Company_Status_Desc ?? null,
    setup_date: rocToIso(basic?.Company_Setup_Date),
    paid_in_capital_twd: basic?.Paid_In_Capital_Amount ?? null,
    district: districtOf(basic?.Company_Location),
    issued_shares: basic?.Equity_Amt || null,
    corporate_directors: (directors ?? [])
      .filter((d) => clean(d.Juristic_Person_Name))
      .map((d) => ({
        position: clean(d.Person_Position_Name),
        entity: clean(d.Juristic_Person_Name),
        shares: d.Person_Shareholding ?? null,
        // Registered shareholding ÷ registered issued shares; null for 有限公司 (no shares) or missing data.
        share_pct: basic?.Equity_Amt > 0 && d.Person_Shareholding > 0 ? Math.round((d.Person_Shareholding / basic.Equity_Amt) * 1000) / 10 : null,
      })),
    directors_total: (directors ?? []).length,
    factories: own.map(toFactory),
    same_address_factories: sameAddress.map(toFactory),
    prc_investment: prcRows.map((r) => ({ approved: rocToIso(r[0]), investor: clean(r[1]), type: clean(r[2]), industry: clean(r[7]) })),
    foreign_investment_approved: foreignRows.length ? rocToIso(foreignRows.map((r) => clean(r['核准日期'])).sort()[0]) : null,
  };
}
