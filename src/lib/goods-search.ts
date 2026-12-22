/** Things people buy, as typed words: "m3", "M3x10", "防潮箱". Shared by the shop filter and the site search. */
export interface Meaning { key: string; value: string; accepts: string[]; names: string[] }
export const meaningOf = (word: string, known: Meaning[]): Meaning[] => {
  const w = word.toLocaleLowerCase('zh-Hant-TW').replace(/^(m\d(?:\.5)?)[x×*]\d+(?:mm)?$/, '$1');
  const exact = known.filter((k) => k.names.includes(w)); if (exact.length) return exact;
  return /[\u4e00-\u9fff]{2}/.test(w) ? known.filter((k) => k.names.some((n) => n.includes(w))) : [];
};
/** "M3 螺絲 台中" -> the goods and the county. Null when no word names something to buy. */
export function readShopQuery(q: string, known: Meaning[], cities: string[]) {
  let city: string | undefined; const goods: Meaning[][] = [];
  // People also write it in one go ("台中螺絲"), so a county name is cut out of the words first.
  const text = q.replace(/台(?=[北中南東])/g, '臺'); const base = cities.map((c) => ({ c, s: c.slice(0, 2) })).sort((a, b) => Number(b.c.endsWith('市')) - Number(a.c.endsWith('市')));
  const hit = cities.find((c) => text.includes(c)) ?? base.find((b) => text.includes(b.s))?.c; if (hit) city = hit;
  const rest = hit ? text.replace(hit, ' ').replace(hit.slice(0, 2), ' ') : text;
  for (const w of rest.split(/\s+/).filter((x) => x && !/^(哪裡|哪裡買|買|附近|市|縣|店|實體店)$/.test(x))) { const m = meaningOf(w, known); if (!m.length) return null; goods.push(m); }
  if (!goods.length) return null;
  const common = goods.reduce((a, b) => { const both = a.filter((x) => b.includes(x)); return both.length ? both : a; });
  return { goods: common[0], city };
}
/** Words that find a product in the shop search: its name split into parts, plus the synonyms. */
export const goodsAliases = (g: { name: string; words: string }) => `${g.name.replace(/[、（）()]/g, ' ')} ${g.words}`.trim().toLowerCase();
