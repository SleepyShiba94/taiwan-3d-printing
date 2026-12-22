"""Shop candidates from two open data sets. Only extracts; the rules that decide what is listed are in scripts/lib/stores.mjs.

  Overture Maps places (CDLA-Permissive-2.0 / Apache-2.0 / CC0): name, phone, website, map point.  -> .cache/overture.json
  財政部 全國營業(稅籍)登記資料集 (政府資料開放授權條款 1.0): businesses operating today, with the registered address. -> .cache/registry-shops.json

Usage: python scripts/stores/open_places.py     needs: pip install duckdb shapely, and .cache/areas.json from osm_extract.py
"""
import csv, io, json, os, re, sys, time, urllib.request, zipfile
import duckdb
from shapely import STRtree, Point, wkb

UA = {'User-Agent': 'TW3DPInfoBot/1.0 (+https://sleepyshiba94.github.io/taiwan-3d-printing/about/)'}
NAMES = '螺絲|螺栓|螺帽|五金|電子材料|電子零件|電子器材|電子百貨|電料|模型|遙控|美術社|美術用品|美術材料|美術器材|畫材|壓克力|塑膠|保麗龍|泡棉|鋁擠|鋁材|鋁業|鋁行|不銹鋼材|鐵材|鋼材|銅材|金屬材料|白鐵|軸承|培林|傳動|皮帶行|油封|滑軌|彈簧|磁鐵|磁石|強磁|油漆|塗料|漆行|漆料|包裝材料|包材|紙器|紙箱|包裝用品|包裝廣場|雷射|雷雕|CNC|車床|鈑金|精密加工|3D|３Ｄ|三維列印|手工藝|手藝|手作材料|拼布|串珠|飾品材料|DIY材料|毛線|化工|橡膠|矽膠|鐘錶材料|鐘錶零件|時鐘|工具|接著劑|膠業|黏著|膠帶|文具|列印|創客|自造|特力屋|振宇|寶家|好博家|Homebox|小北百貨|大創|DAISO|順發|原價屋|金玉堂|九乘九|光南|城乙|玩具e哥|華燈市|虹牌|青葉油漆|IKEA|宜家|燈飾|燈具|研磨|砂輪|砂布|潤滑油'
MAX_AGE = 20 * 86400

def fresh(path): return os.path.exists(path) and time.time() - os.path.getmtime(path) < MAX_AGE
def get(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300)

def overture():
    os.makedirs('.cache/overture', exist_ok=True); pq = '.cache/overture/tw.parquet'; c = duckdb.connect(); c.execute("set memory_limit='3GB'; set threads=4")
    if not fresh(pq):
        page = get('https://overturemaps-us-west-2.s3.amazonaws.com/?prefix=release/&delimiter=/&list-type=2').read().decode()
        release = sorted(set(re.findall(r'release/(\d{4}-\d\d-\d\d\.\d+)/', page)))[-1]; print('overture release', release)
        c.execute("install httpfs; load httpfs; set s3_region='us-west-2'")
        c.execute(f"copy (select * from read_parquet('s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*') where bbox.xmin between 118 and 122.3 and bbox.ymin between 21.7 and 26.5) to '{pq}.part' (format parquet)")
        if os.path.getsize(pq + '.part') < 60e6: raise SystemExit('overture file too small')
        os.replace(pq + '.part', pq); open('.cache/overture/release.txt', 'w').write(release)
    areas = json.load(open('.cache/areas.json', encoding='utf8')); trees = {}
    for k in ('county', 'district'): rows = areas[k]; g = [wkb.loads(h, hex=True) for _, h in rows]; trees[k] = (STRtree(g), g, [n for n, _ in rows])
    def find(kind, p):
        t, g, n = trees[kind]; hit = min(t.query(p, predicate='within'), key=lambda i: g[i].area, default=None); return None if hit is None else n[hit]
    rows = c.execute(f"""select id, names.primary, confidence, phones[1], websites[1], list_filter(socials, lambda s: s like '%facebook%')[1], addresses[1].freeform, addresses[1].locality, basic_category, operating_status, bbox.xmin, bbox.ymin, sources[1].dataset, substr(sources[1].update_time, 1, 10)
        from '{pq}' where regexp_matches(names.primary, ?, 'i') and coalesce(operating_status, 'open') = 'open'""", [NAMES]).fetchall()
    out = []
    for i, name, conf, phone, web, fb, addr, loc, cat, _, x, y, ds, ts in rows:
        p = Point(x, y); district = find('district', p); city = find('county', p) or areas['missing'].get(district)
        if city: out.append(dict(id=i, name=name, conf=round(conf or 0, 2), phone=phone, website=web, facebook=fb, address=addr, locality=loc, cat=cat, city=city, district=district, lon=round(x, 6), lat=round(y, 6), dataset=ds, updated=ts))
    if len(out) < 4000: raise SystemExit(f'overture: only {len(out)} rows')
    json.dump(dict(release=open('.cache/overture/release.txt').read() if os.path.exists('.cache/overture/release.txt') else '2026-12-16.0', rows=out), open('.cache/overture.json', 'w', encoding='utf8'), ensure_ascii=False); print('overture', len(out))

def registry():
    os.makedirs('.cache/fia', exist_ok=True); z = '.cache/fia/BGMOPEN1.zip'
    if not fresh(z):
        with get('https://eip.fia.gov.tw/data/BGMOPEN1.zip') as r, open(z + '.part', 'wb') as f:
            while b := r.read(1 << 20): f.write(b)
        if os.path.getsize(z + '.part') < 30e6: raise SystemExit('registry file too small')
        os.replace(z + '.part', z)
    names = re.compile(NAMES, re.I); trades = {}; out = []; total = 0; day = None
    with zipfile.ZipFile(z) as arc, io.TextIOWrapper(arc.open(arc.namelist()[0]), encoding='utf-8-sig', errors='replace') as f:
        r = csv.reader(f); head = next(r)
        if head[:4] != ['營業地址', '統一編號', '總機構統一編號', '營業人名稱'] or head[8] != '行業代號': raise SystemExit(f'registry columns changed: {head}')
        for x in r:
            if not x[1]: day = day or x[0]; continue
            total += 1
            if len(x) >= 16 and names.search(x[3]) or x[8] == '476313':
                trades.update({x[i]: x[i + 1].strip() for i in (8, 10, 12, 14) if x[i]}); out.append(dict(tax=x[1], head=x[2], name=x[3].strip(), address=x[0], since=x[5], org=x[6], codes=[c for c in (x[8], x[10], x[12], x[14]) if c]))
    if total < 1_300_000: raise SystemExit(f'registry: only {total} businesses')
    json.dump(dict(date=day, total=total, trades=trades, rows=out), open('.cache/registry-shops.json', 'w', encoding='utf8'), ensure_ascii=False); print('registry', total, len(out), day)

todo = sys.argv[1:] or ['overture', 'registry']
for t in todo: {'overture': overture, 'registry': registry}[t]()
