// Pure rules for turning shop records into store entries. Tested in tests/scripts/stores.test.mjs.
export const CITIES = ['基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'];

/** Chains count once as a channel; their branches are counted separately. */
export const CHAINS = [
  ['zhenyu', '振宇五金', /振宇五金/, 'hardware'], ['trplus', '特力屋', /^(B&Q ?)?特力屋|^B&Q$/, 'homecenter'], ['baojia', '寶家', /^寶家/, 'homecenter'], ['homebox', 'Homebox 好博家', /homebox|好博家/i, 'homecenter'],
  ['showba', '小北百貨', /小北百貨/, 'variety'], ['daiso', '大創百貨', /大創(?!始|新|作|意|業|客)|^daiso/i, 'variety'], ['sunfar', '順發3C', /順發 ?(?:3C|電腦|量販|數位)/i, 'computer'], ['coolpc', '原價屋', /原價屋/, 'computer'],
  ['101stationery', '101文具天堂', /101 ?文具/, 'stationery'], ['jyt', '金玉堂', /金玉堂(?!銀|金|珠)/, 'stationery'], ['9x9', '九乘九文具專家', /九乘九/, 'stationery'], ['kuangnan', '光南大批發', /光南/, 'stationery'],
  ['chengyi', '城乙化工', /城乙化工/, 'chemical'], ['toyeg', '玩具e哥', /玩具e哥/i, 'model'], ['taichung-hw', '大台中五金百貨', /大台中五金/, 'hardware'], ['ikea', 'IKEA', /^ikea|宜家家居/i, 'homecenter'],
  ['huadeng', '華燈市', /華燈市/, 'lighting'], ['rainbow-paint', '虹牌油漆', /虹牌油漆/, 'paint'], ['chingyeh', '青葉油漆', /青葉油漆/, 'paint'],
];

const RULES = [
  ['printing', /3D ?列印|3D ?print|3D ?印|三維列印|積層製造|列印工作室/i], ['fasteners', /螺絲|螺栓|螺帽/], ['magnets', /磁鐵|磁石|強磁/], ['motion', /軸承|培林|傳動|皮帶行|油封|滑軌/],
  ['springs', /彈簧(?!床)/], ['electronics', /電子材料|電子零件|電子器材|電子百貨/], ['electrical', /電料/], ['plastics', /塑膠(?!袋)|壓克力|保麗龍|泡棉/], ['rubber', /橡膠|矽膠/],
  ['metal', /鋁擠|鋁材|鋁業|鋁行|不銹鋼材|鐵材|鋼材|銅材|金屬材料|白鐵/], ['art', /美術社|美術用品|美術材料|美術器材|畫材|文具美術/], ['model', /模型|遙控/], ['craft', /手工藝|手藝|手作材料|拼布|串珠|飾品材料|DIY材料|毛線/],
  ['adhesives', /接著劑|膠業|黏著/], ['chemical', /化工原料|(?<!文|新)化工(?!儀|務|系|作)/], ['packaging', /包裝材料|包材|紙器|紙箱|包裝用品|包裝廣場/], ['laser', /雷射(切割|雕刻|加工)|雷雕|CNC|車床|鈑金|精密加工/i], ['clock', /鐘錶材料|鐘錶零件/],
  ['paint', /油漆|塗料|漆行|漆料/], ['tools', /工具/], ['hardware', /五金/],
];
const TAGS = { hardware: 'hardware', doityourself: 'hardware', paint: 'paint', tool_hire: 'tools', tools: 'tools', '3d_printing': 'printing', craft: null, art: null, model: 'model', packaging: 'packaging' };
const NOT_USEFUL = /彈簧床|床墊|汽車|機車|輪胎|水族|寵物|餐具|烘焙|麵包|蛋糕|手作.*(茶|咖啡|飲|餅|麵|食)|美容|美髮|美甲|理容|鐵捲門|鋁門窗|門窗|磁磚|衛浴|廚具|檳榔|肥料|農藥|農業資材|茶葉|便當|小吃|服飾|窗簾|傢俱|家具|夾娃娃|彩券|當舖|畫廊|藝廊|眼鏡|診所|冷氣|冷凍|瓦斯|淨水|飲用水|花藝|金紙|佛具|沖印|房屋|模型車租|CNC車床$|裝潢工程|土木工程|防水工程|打鎖|刻印|鎖匙|洗衣|裁縫|西服|制服|數位影像|地坪|球場|工程|辦公大樓|開模|機械|工業區|工務段|堆置場|文化工作|鎖印|(?:一|二|三)?廠$|[^料]工廠$|銀樓|地板|視聽|音響|宗教|香品|山產|農機|淨化|消毒|綠化|拉門|門簾|隔簾/;
const GENERIC = /^(五金|五金行|五金百貨|五金店|五金生活雜貨|水電|水電行|水電材料行?|雜貨店?|油漆|油漆行|DIY|工具行?|文具店?|手工藝品?(專賣店)?|包裝材料區|化學化工原料|遙控車店|五金水電行?|水電五金行?|CNC車床|電料行|模型店|布行|招牌壓克力製品加工|專業產銷包裝材料.*)$/;

export function classify(name, tags = {}) {
  if (NOT_USEFUL.test(name) || GENERIC.test(name.trim())) return null;
  const chain = CHAINS.find(([, , re]) => re.test(name)); if (chain) return { type: chain[3], chain: chain[0] };
  for (const [type, re] of RULES) if (re.test(name)) return { type };
  const tag = TAGS[tags.shop]; return tag ? { type: tag } : null;
}

export const normCity = (s) => s?.replace(/^台/, '臺').replace(/巿/, '市');
/** Reads county, district and the street part from a written address. Old pre-2014 names are mapped to today's. */
export function parseAddress(raw) {
  let a = String(raw ?? '').normalize('NFKC').replace(/巿/g, '市').replace(/\s+/g, '').replace(/^(臺灣|台灣)?\d{3,6}/, '').replace(/^(臺灣|台灣)/, '').replace(/^台(?=[北中南東])/, '臺').replace(/桃園縣(..)市/, '桃園市$1區').replace(/桃園縣(..)[鄉鎮]/, '桃園市$1區').replace(/高雄縣(..)[市鄉鎮]/, '高雄市$1區').replace(/臺([中南])縣(..)[市鄉鎮]/, '臺$1市$2區').replace(/臺北縣(..)[市鄉鎮]/, '新北市$1區');
  const city = CITIES.find((c) => a.startsWith(c)); if (!city) return { address: a };
  const rest = a.slice(3); const m = rest.match(/^(前鎮區|平鎮區|左鎮區|新市區|[^\d路街道]{1,4}?[區鄉鎮市])/);
  return { city, district: m?.[1], address: a };
}
/**
 * Google Maps link (public URL scheme: no API key, no cost).
 * With a written address: name + address. Without one: the stored point itself, because a name + district search opened a different shop in one case out of four.
 */
const label = (s) => `${s.name}${s.branch && !s.name.includes(s.branch) ? ` ${s.branch}` : ''}`;
const search = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q.trim())}`;
export const mapsUrl = (s) => (!s.address && s.lat ? search(`${s.lat},${s.lon}`) : search(`${label(s)} ${s.address ?? `${s.city ?? ''}${s.district ?? ''}`}`));
/** Second link for shops that open as a bare point: look the name up to read reviews and hours. */
export const mapsNameUrl = (s) => (!s.address && s.lat ? search(`${label(s)} ${s.city ?? ''}${s.district ?? ''}`) : null);

/**
 * One channel per shop name for local chains ("旺客隆五金百貨", "旺客隆大賣場"): the distinctive part of the name when the rest is only a kind of store.
 * This is a counting rule. It does not claim that shops with the same name have the same owner. Single-shop words such as 五金行 are left alone.
 */
export function brandKey(name) {
  const n = name.normalize('NFKC').replace(/\(.*?\)/g, '').replace(/\s*-\s*.*$/, '').trim();
  const known = NAMED.find((k) => n.startsWith(k)); if (known) return known.replace('大賣場', '');
  if (/^(?:10元|五金|DIY)/.test(n)) return null;
  const m = n.match(/^(.{2,5}?)(?:生活|日用|家庭|食品|五金|百貨|綜合|連鎖|超級|量販|大批發|居家|\/| )+(?:生活|日用|日用品|家庭|食品|五金|百貨|綜合|連鎖|超市|超商|量販|大賣場|賣場|廣場|市場|批發|零售|總匯|商場|館|店|商行|用品|\/|或|行)*(?:\s.*|[\u4e00-\u9fff]{1,3}店)?$/);
  if (!m || /五金行$/.test(n) && !/百貨|賣場|量販|超/.test(n)) return LONE.has(n) ? n : null;
  return m[1];
}
/** Channels = chains + shop names. Branches and same-name shops are not added up. */
export function channelKeys(stores) { return new Set(stores.map((s) => (s.chain ? `chain:${s.chain}` : `shop:${brandKey(s.name) ?? s.id}`))); }
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } };
const plainName = (n) => n.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '').replace(/股份有限公司|有限公司/g, '');
/** Entries of the online buying page that are the same business as a shop on the map (same website, or the names share their first four characters). */
export function alsoOnMap(vendors, stores) {
  const hosts = new Set(stores.flatMap((s) => (s.website && !/facebook|google|shopee|line\.me|sites\./.test(s.website) ? host(s.website) : [])));
  const names = stores.map((s) => plainName(s.name));
  return vendors.filter((v) => hosts.has(host(v.url)) || names.some((n) => n.length >= 3 && (n.slice(0, 4) === plainName(v.name).slice(0, 4) || plainName(v.name).includes(n))));
}
const LONE = new Set(['旺客隆', '全方位', '特欣行', '大龍大賣場']);
const NAMED = ['旺客隆', '正一大賣場', '正一', '3D列印基地站', 'ULA 立體智動', '起點設計', '涵馥堂'];

const DAYS = { Mo: '週一', Tu: '週二', We: '週三', Th: '週四', Fr: '週五', Sa: '週六', Su: '週日', PH: '國定假日' };
/** OpenStreetMap opening_hours -> readable Chinese. Returns null for syntax we cannot translate safely. */
export function hoursZh(v) {
  if (!v) return null; if (v.trim() === '24/7') return '24 小時';
  const out = v.trim().replace(/;\s*$/, '').replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (d) => DAYS[d]).replace(/週一-週日/g, '每日').replace(/(週.|國定假日)-(週.)/g, '$1至$2').replace(/,\s*(?=週|國)/g, '、').replace(/\boff\b|\bclosed\b/gi, '公休').replace(/;\s*/g, '；').replace(/(\d)-(\d)/g, '$1–$2').replace(/,\s*(?=\d)/g, '、');
  return /[A-Za-z"|]/.test(out) || out.length > 90 ? null : out;
}
export function phoneTw(v) {
  if (!v) return null; let d = v.split(/[;,/]/)[0].replace(/^\+?886[-\s]*\(?0?\)?/, '0').replace(/[^\d#]/g, ''); if (!d.startsWith('0')) return null;
  const area = d.match(/^(037|049|089|082|0826|0836|09\d\d|080\d|0[2-8])/)?.[1]; if (!area || d.split('#')[0].length < 9 || d.split('#')[0].length > 10) return null; // e.g. 02-87681536, 07-3928056
  const rest = d.slice(area.length); return area.startsWith('09') ? `${area}-${rest.slice(0, 3)}-${rest.slice(3)}` : `${area}-${rest}`;
}
export const nameKey = (n) => n.normalize('NFKC').toLowerCase().replace(/[\s（）()·.．、\-－]|股份有限公司|有限公司|企業社|實業|商行|[社行店]$/g, '').replaceAll('台', '臺');
/** The distinctive part of a shop name, to see that 勝博五金 and 勝博五金行有限公司 in one district are one shop. */
export const coreName = (n) => nameKey(n).replace(/[^a-z0-9\u4e00-\u9fff]/g, '').replace(/五金百貨|五金|百貨|水電|建材|材料|企業|工業|實業|專賣|工具|油漆|電料|模型|文具|塑膠|螺絲|手工藝|手藝|包裝|包材|公司|[行店社]$/g, '');
const metres = (a, b) => Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 101000);
/** Same shop = same name within 300 m, same name and written address, same kind at the same address or on the same landline, or one chain within 150 m. Curated and official rows come first and win. */
export function dedupe(rows) {
  const kept = []; const by = new Map(); const spots = new Map(); const lines = new Map(); const chains = new Map(); let removed = 0;
  for (const r of rows) {
    const k = nameKey(r.name); const list = by.get(k) ?? [];
    const spot = r.address && `${r.type}|${String(r.address).replace(/[-之]\d+號|(?:1|一)樓$/g, (m) => (m.endsWith('號') ? m : '')).replace(/([一二三四五六七八九])段/, (_, d) => `${'一二三四五六七八九'.indexOf(d) + 1}段`)}`; const line = r.phone && !r.phone.startsWith('09') && !r.chain ? `${r.city}|${r.type}|${r.phone}` : null;
    const twin = (spot && spots.get(spot)) || (line && lines.get(line)) || (r.chain && r.lat && (chains.get(r.chain) ?? []).find((x) => x.lat && metres(x, r) < 150)) || list.find((x) => (x.lat && r.lat && metres(x, r) < 300) || (x.city === r.city && x.district && x.district === r.district && (!x.lat || !r.lat || x.address === r.address) && (!r.branch || x.branch === r.branch)));
    if (twin) { removed += 1; twin.phone ??= r.phone; twin.hours ??= r.hours; twin.website ??= r.website; twin.address ??= r.address; twin.lat ??= r.lat; twin.lon ??= r.lon; twin.tax_id ??= r.tax_id; twin.facebook ??= r.facebook; twin.codes ??= r.codes; continue; }
    list.push(r); by.set(k, list); kept.push(r); if (spot) spots.set(spot, r); if (line) lines.set(line, r); if (r.chain) chains.set(r.chain, [...(chains.get(r.chain) ?? []), r]);
  }
  return { rows: kept, removed };
}
