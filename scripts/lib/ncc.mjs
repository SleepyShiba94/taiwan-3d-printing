// Pure helpers for the NCC "電信設備審驗合格清單" (data.gov.tw dataset 5996).
// Each row is one approval of a radio-equipped device: brand (廠牌), model, the applicant who took regulatory
// responsibility in Taiwan (申請廠商) and, when filled in, the manufacturer (製造廠商).

/** Normalises a brand label for exact matching: lower case, no whitespace. */
export const normBrand = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, '');

const clean = (s) => {
  const v = String(s ?? '').replace(/\s+/g, ' ').trim();
  return v || null;
};

/** 'YYYYMMDD' -> 'YYYY-MM-DD' (null when malformed). */
export function ymdToIso(raw) {
  const m = String(raw ?? '').trim().match(/^(\d{4})(\d{2})(\d{2})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/**
 * Selects approvals whose 廠牌 exactly matches (after normalisation) one of a brand's configured labels.
 * Exact matching avoids false hits such as a phone maker whose company name happens to contain "創想".
 * @param {Array<Record<string,string>>} rows parsed CSV objects
 * @param {Map<string,string[]>} brandLabels brand id -> NCC brand labels
 */
export function selectApprovals(rows, brandLabels) {
  const lookup = new Map();
  for (const [id, labels] of brandLabels) for (const l of labels) lookup.set(normBrand(l), id);
  const out = [];
  const seen = new Set();
  for (const r of rows) {
    const brandId = lookup.get(normBrand(r['廠牌']));
    if (!brandId) continue;
    const record = {
      brand_id: brandId,
      brand_label: clean(r['廠牌']),
      device: clean(r['設備名稱']),
      model: clean(r['型號']),
      applicant: clean(r['申請廠商']),
      manufacturer: clean(r['製造廠商']),
      approved: ymdToIso(r['審驗日期']),
      certificate: clean(r['填報貿易e網的認證號碼']) ?? clean(r['審定證明編號']),
      valid: String(r['驗證明是否仍屬有效'] ?? '').trim().toUpperCase() === 'Y',
    };
    const key = `${record.certificate}|${record.model}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(record);
  }
  return out.sort((a, b) => a.brand_id.localeCompare(b.brand_id) || String(b.approved).localeCompare(String(a.approved)) || String(a.model).localeCompare(String(b.model)));
}
