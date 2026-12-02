// Pure helpers for turning Ministry of Labor open-data course rows into site records.

export const OFFICIAL_CITIES = [
  '基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣',
  '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市',
  '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣',
];

const PRINTING = /3D\s*列印|3D\s*印表|積層製造|FDM|3D\s*打印/i;
const MODELING = /3D\s*建模|Fusion\s*360|Solid\s*Works|Blender|Rhino|Tinkercad|3D\s*繪圖|參數化設計|3D\s*模型/i;
const SCANNING = /3D\s*掃描|逆向工程/i;
// Names that mention 3D but are not about making printable objects.
const EXCLUDE = /3D\s*室內|室內設計|室內空間|無人機|動畫|遊戲|\bAR\b|\bVR\b|元宇宙|BIM|建築|渲染|影片|光固化/i;

/** Returns 'printing' | 'modeling' | 'scanning' | null for a course name. */
export function classifyTopic(name) {
  const n = String(name ?? '');
  if (PRINTING.test(n) && !/光固化/.test(n)) return 'printing';
  if (EXCLUDE.test(n)) return null;
  if (SCANNING.test(n)) return 'scanning';
  if (MODELING.test(n)) return 'modeling';
  return null;
}

/** Normalises a county/city string to the official name, or '其他'. */
export function normalizeCity(raw) {
  const s = String(raw ?? '').trim().replace(/^台/, '臺');
  const hit = OFFICIAL_CITIES.find((c) => s.startsWith(c) || s.includes(c));
  return hit ?? '其他';
}

/** 'YYYYMMDD' (or 'YYYY-MM-DD', or ROC 'YYYMMDD') → 'YYYY-MM-DD' | null */
export function parseDate(raw) {
  const s = String(raw ?? '').replace(/[^\d]/g, '');
  let y, m, d;
  if (s.length === 8) [y, m, d] = [s.slice(0, 4), s.slice(4, 6), s.slice(6, 8)];
  else if (s.length === 7) [y, m, d] = [String(Number(s.slice(0, 3)) + 1911), s.slice(3, 5), s.slice(5, 7)];
  else return null;
  const iso = `${y}-${m}-${d}`;
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== iso) return null;
  return iso;
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). Returns array of string arrays. */
export function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = String(text).replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f !== '')) rows.push(row);
  return rows;
}

/** Parses CSV with a header row into an array of objects keyed by trimmed header names. */
export function parseCsv(text) {
  const [header, ...body] = parseCsvRows(text);
  if (!header) return [];
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const toNumber = (v) => {
  const n = Number(String(v ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/** Parses the 6614 fee field, e.g. "學員負擔：1840;政府負擔：3061" → { student: 1840, government: 3061 } */
export function parseFeeSplit(raw) {
  const s = String(raw ?? '');
  const student = s.match(/學員負擔[：:]\s*([\d,]+)/);
  const gov = s.match(/政府負擔[：:]\s*([\d,]+)/);
  return { student: student ? toNumber(student[1]) : null, government: gov ? toNumber(gov[1]) : null };
}

/**
 * Converts a raw row from either dataset into a course record, or null if not relevant / invalid.
 * kind: 'industry' (產業人才投資方案, dataset 59296) | 'branch' (分署自辦在職訓練, dataset 6614)
 */
export function toCourse(row, kind, { today, source, url }) {
  const name = row['課程名稱'];
  const topic = classifyTopic(name);
  if (!topic) return null;
  const code = String(row['課程代碼'] ?? '').trim();
  const start = parseDate(row['開訓日期']);
  const end = parseDate(row['結訓日期']);
  if (!code || !start || !end) return null;
  if (end < today) return null;
  let fee = 0;
  let studentFee = null;
  if (kind === 'industry') fee = toNumber(row['每人訓練費用']);
  else {
    const split = parseFeeSplit(row['負擔費用']);
    studentFee = split.student;
    fee = (split.student ?? 0) + (split.government ?? 0);
  }
  return {
    id: `mol-${kind === 'industry' ? '' : 'b'}${code}`,
    name: name.trim(),
    provider: String(row['訓練單位名稱'] ?? row['辦理單位'] ?? '').trim(),
    program: kind === 'industry' ? '產業人才投資方案' : '分署自辦在職訓練',
    city: normalizeCity(row['縣市別辦訓地'] ?? row['訓練地點']),
    course_code: code,
    hours: toNumber(row['訓練時數']),
    fee_twd: fee,
    ...(studentFee !== null ? { student_fee_twd: studentFee } : {}),
    start,
    end,
    topic,
    url,
    source,
  };
}

/** Today's date in Asia/Taipei as YYYY-MM-DD. */
export function taipeiToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(now);
}

export function sortCourses(list) {
  return [...list].sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}
