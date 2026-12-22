// Pure rules that turn the two open data sets (scripts/stores/open_places.py) into shop entries. Tested in tests/scripts/open-places.test.mjs.
import { classify, nameKey, normCity, parseAddress, phoneTw } from './stores.mjs';

const PUA = /[\ue000-\uf8ff]|[\u{f0000}-\u{10ffff}]/u; // characters outside Unicode that no phone or map can show
const clean = (s) => String(s ?? '').normalize('NFKC').replace(/[\s\u3000]+/g, ' ').trim();
/** 臺中市東　區振興里００８鄰信義街１１１號（１樓） -> { city, district, address without village and neighbourhood } */
export function registryAddress(raw) {
  const a = clean(raw).replace(/\s/g, '').replace(/[―—–]/g, '-').replace(/\((\d+樓)\)/g, '$1').replace(/號[一1]樓$/, '號1樓').replace(/(\d)[一](\d)/g, '$1-$2');
  const p = parseAddress(a); if (!p.city || !p.district) return p;
  let rest = p.address.slice(p.city.length + p.district.length).replace(/^[^\d路街道巷號]{1,4}?里(?!里)(?=\d|[^\d]{2,}(?:路|街|道|巷|號))(?:\d+鄰)?/, '').replace(/^[^\d路街道巷號]{2,3}?村(?=\d+鄰|[^\d]+(?:路|街|道|巷)\S*號)/, (v) => v).replace(/\d+鄰/, '');
  if (/^\d/.test(rest)) rest = p.address.slice(p.city.length + p.district.length).replace(/\d+鄰/, ''); // no road name: the village is part of the address
  if (!/號/.test(rest)) rest = p.address.slice(p.city.length + p.district.length);
  return { city: p.city, district: p.district, address: `${p.city}${p.district}${rest}` };
}
export const houseNumber = (a) => { const t = clean(a).replace(/\s/g, ''); return (t.match(/(\d+(?:[-之]\d+)?)號/) ?? t.match(/No\.?(\d+(?:[-之]\d+)?)/i))?.[1].replace('之', '-') ?? null; };
const upperFloor = (a) => /(?:[2-9]|[1-9]\d|[二三四五六七八九十]+)樓|地下/.test(a.replace(/號.*?1樓/, '號'));

const RETAIL = /^4[78]/; const WHOLESALE = /^4[56]/;
/** Kinds where a wholesaler is worth listing: screws, bearings, magnets and boards are often sold over the counter by trade suppliers. */
const TRADE = new Set(['fasteners', 'electronics', 'electrical', 'motion', 'springs', 'magnets', 'packaging', 'tools', 'adhesives', 'plastics', 'rubber', 'paint', 'chemical', 'model', 'craft', 'art']);
const SHOP_NAME = /(?:行|店|社|百貨|館|坊|中心|商場|廣場|賣場|城|材料|模型|五金)$/;
const COMPANY = /股份有限公司|有限公司/;
/** A business that is registered as open today. Not proof of a shop front, so only names and trades that point to one are listed. */
export function registryShop(r) {
  const name = clean(r.name); const main = r.codes[0] ?? ''; const c = classify(name, {});
  if (!c && main === '476313' && /模型|玩具|模界|模坊/.test(name)) return finish({ type: 'model' });
  if (c?.type === 'printing') return finish(c, true); // one-person studios are often upstairs and by appointment
  if (!c || c.chain || /營業人|籌備處|倉庫|工廠|製造|分廠|辦事處/.test(name) || /^4871/.test(main)) return null;
  const retail = RETAIL.test(main); const wholesale = WHOLESALE.test(main); if (!retail && !wholesale) return null;
  if (/^(?:4641|4651|4653|4843|4841|4842|4691|472|473|452|454|455|475|4744|4745|4852|4865|4861|4862)/.test(main) && !['clock', 'craft', 'packaging'].includes(c.type) && !/^(?:46993|46992[35]|474411|485214|485217)/.test(main) && !/五金|螺絲|工具|電子材料|油漆/.test(name)) return null;
  if (COMPANY.test(name)) { if (c.type === 'hardware' ? !retail : !(retail || TRADE.has(c.type))) return null; if (['plastics', 'rubber', 'chemical', 'packaging', 'paint', 'tools'].includes(c.type) && !retail && !/材料|壓克力|包材|化工原料|工具|油漆|磁|矽膠/.test(name)) return null; } else if (!SHOP_NAME.test(name)) return null;
  if (c.type === 'art' && !/^(?:4761|4581|4852|4711|4719|4712)/.test(main)) return null; // many 美術社 make signboards
  return finish(c);
  function finish(k, anyFloor) {
    const p = registryAddress(r.address); if (!p.city || !p.district || PUA.test(name + p.address) || !houseNumber(p.address) || (!anyFloor && upperFloor(p.address))) return null;
    return { name, type: k.type, city: p.city, district: p.district, address: p.address, tax_id: r.tax, wholesale: WHOLESALE.test(main) || undefined, maker: /^[123]/.test(main) || undefined, codes: r.codes };
  }
}

/** Kinds of place that share a word with our shops but sell something else: 小螺絲美學 (beauty), 順發車業 (vehicles), 鹽水雞師大創始店 (food). */
const WRONG_PLACE = /food|restaurant|coffee|bar$|beauty|salon|health|clinic|dental|pharmacy|farm|vehicle|automotive|motor|education|school|college|community|government|station|religio|real_estate|hotel|lodg|travel|financ|bank|media|clothing|apparel|fashion|jewel|pet_|veterin|sport|fitness|event_space|museum|landmark|park|laundry|home_service|hvac|plumb|recycl|flowers/;
const WRONG_NAME = /電機行|工會|公會|協會|學會|聯盟|粉絲團|同好|社團|回收|維修|修理|修復|凹痕|施工|裝潢|門窗|鋁窗|窗簾|搬家|畜牧|集團|總公司|學校|學院|大學|教學|教室|課程|工業股份|科技股份|紀念品|當鋪|出租|租借|招牌|廣告|印刷|影印|攤車|停車|展示間|測試|代工廠|源头|厂/;
/** Factories that make bags, buckets or tyres: a plastics or rubber company is only listed when its name or trade points to sheet, foam, seals or retail. */
const MAKER_OK = /壓克力|保麗龍|泡棉|矽膠|O型環|油封|膠板|材料|行$/;
const SIMPLIFIED = /[们这为说对时会过来东车长门问间见贝语话认识让请谢读书图电脑产业厂网龙机丝开关选购个种样铝钢铁级]/;
/** An open map place. `twin` is the registry entry of the same name in the same place, if any: then the place is known to be trading today. */
export function mapPlace(o, twin) {
  const name = clean(o.name).replace(/^[\s|｜-]+|[\s|｜-]+$/g, '').replace(/\s*[（(](?:電話不|歡迎|請|line|誠|專營|週).*$/i, '').slice(0, 40); if (SIMPLIFIED.test(name) || WRONG_NAME.test(name)) return null;
  if (WRONG_PLACE.test(o.cat ?? '') && !twin) return null; const c = classify(name, {}); if (!c) return null;
  if (['plastics', 'rubber'].includes(c.type) && !MAKER_OK.test(name) && (/^[123]/.test(twin?.main ?? '') || !twin && /manufact|corporate|b2b/.test(o.cat ?? '') || COMPANY.test(name) && !/^4/.test(twin?.main ?? ''))) return null;
  if (!twin && (o.conf < (c.chain ? 0.75 : 0.5))) return null;
  if (c.chain && /food|beauty|farm|pharm|education|vehicle|home_service/.test(o.cat ?? '')) return null;
  const city = normCity(o.city); const near = normCity(clean(o.locality)); if (/^[臺新桃高基嘉]..?市$/.test(near) && near.length === 3 && near !== city && /市$/.test(city)) return null; // written town and map point disagree
  const written = clean(o.address).replace(/\s/g, ''); let address;
  if (twin && (!houseNumber(written) || houseNumber(written) === houseNumber(twin.address) || twin.exact)) address = twin.address;
  else if (/^[\u4e00-\u9fff\d\-之]+號(?:[一1]樓|1F)?$/.test(written) && !/號.+號/.test(written)) { const p = parseAddress(written); if (p.city ? p.city === city && p.district === o.district : /^[^\d區鄉鎮]{1,8}(?:路|街|道|巷)/.test(written)) address = p.city ? p.address : `${city}${o.district ?? ''}${written}`; }
  const phone = /^\+?886/.test(o.phone ?? '') ? phoneTw(o.phone) : null; if (o.phone && !/^\+?886/.test(o.phone) && !twin) return null;
  const site = /^https?:\/\/[^\s]+\.[^\s]+$/.test(o.website ?? '') && !/goo\.gl|google\.|wa\.me/.test(o.website) ? o.website : null;
  if (!twin && !phone && !address && !site) return null;
  return { name, type: c.type, chain: c.chain, city, district: o.district ?? undefined, address, phone: phone && !/8888888|0000000/.test(phone) ? phone : undefined, website: site ?? undefined, facebook: o.facebook ?? undefined, lat: o.lat, lon: o.lon, tax_id: twin?.tax_id, registered: address && address === twin?.address && !twin.exact ? true : undefined, wholesale: WHOLESALE.test(twin?.main ?? '') || undefined, maker: /^[123]/.test(twin?.main ?? '') || undefined, codes: twin?.codes };
}

/** Registry entries by name + district, so that a map place finds its own registration. */
export function registryIndex(rows) {
  const by = new Map();
  for (const r of rows) { const p = registryAddress(r.address); if (!p.city) continue; const k = `${nameKey(clean(r.name))}|${p.city}`; (by.get(k) ?? by.set(k, []).get(k)).push({ tax_id: r.tax, district: p.district, address: p.address, number: houseNumber(p.address), main: r.codes[0] ?? '', codes: r.codes }); }
  return (name, city, district, address) => {
    const list = by.get(`${nameKey(clean(name))}|${normCity(city)}`) ?? []; const n = houseNumber(address);
    const exact = n && list.filter((x) => x.number === n); if (exact?.length === 1) return { ...exact[0], exact: true };
    const local = list.filter((x) => x.district === normCity(district)); return local.length === 1 ? { ...local[0], exact: false } : null;
  };
}
