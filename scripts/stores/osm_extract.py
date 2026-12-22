"""Extract shops that 3D printing users may need from an OpenStreetMap Taiwan extract (ODbL, (c) OpenStreetMap contributors).

Usage: python scripts/stores/osm_extract.py <taiwan.osm.pbf> <out.json>     needs: pip install osmium shapely
County and district come from the administrative boundaries in the same file, not from guesses.
"""
import json, re, sys
import osmium
from shapely import STRtree, Point, wkb

SHOPS = set('hardware doityourself electronics art craft model tool_hire trade paint fabric haberdashery sewing packaging metal plastic 3d_printing tools houseware variety_store building_materials electrical hobby stationery printing toys games glaziery rubber wholesale industrial machinery computer jewelry_supplies general department_store furniture'.split())
KEYWORDS = re.compile('螺絲|五金|電子材料|電子零件|模型|美術|壓克力|塑膠|鋁|軸承|彈簧|磁鐵|油漆|塗料|包裝|包材|紙器|雷射|雷雕|3D|手工藝|手作|手藝|材料|工具|接著|膠業|化工|電料|皮帶|傳動|油封|矽膠|橡膠|泡棉|串珠|鐘錶|CNC|特力屋|振宇|寶家|大創|小北|創客|自造')
fac = osmium.geom.WKBFactory()

class Areas(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.rows = []
    def area(self, a):
        t = a.tags
        if t.get('boundary') == 'administrative' and t.get('admin_level') in ('4', '6', '7', '8') and t.get('name'):
            try: self.rows.append((t['name'], wkb.loads(fac.create_multipolygon(a), hex=True)))
            except Exception: pass  # broken multipolygon in the source

class Shops(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.rows = []
    def add(self, o, kind, lon, lat):
        t = o.tags; name = t.get('name') or ''
        if any(k.startswith(('disused', 'abandoned', 'was:')) for k in (x.k for x in t)): return
        if name and (t.get('shop') in SHOPS or t.get('craft') or ((t.get('shop') or t.get('office') or t.get('industrial')) and KEYWORDS.search(name))):
            self.rows.append(dict(id=f'{kind}/{o.id}', lon=round(lon, 6), lat=round(lat, 6), ts=str(o.timestamp)[:10], tags={x.k: x.v for x in t if re.match(r'(name|name:zh|brand|branch|shop|craft|office|industrial|phone|contact:.*|opening_hours|website|addr:.*|email)$', x.k)}))
    def node(self, n):
        if len(n.tags) > 1: self.add(n, 'node', n.location.lon, n.location.lat)
    def way(self, w):
        if w.tags.get('name') and any(w.tags.get(k) for k in ('shop', 'craft', 'office', 'industrial')):
            pts = [n.location for n in w.nodes if n.location.valid()]
            if pts: self.add(w, 'way', sum(p.lon for p in pts) / len(pts), sum(p.lat for p in pts) / len(pts))

src, out = sys.argv[1:3]
areas = Areas(); areas.apply_file(src, filters=[osmium.filter.KeyFilter('boundary')])
county = [(n.replace('台', '臺'), g) for n, g in areas.rows if re.fullmatch(r'\S{2}[縣市]', n) and n.replace('台', '臺') in '基隆市臺北市新北市桃園市新竹市新竹縣苗栗縣臺中市彰化縣南投縣雲林縣嘉義市嘉義縣臺南市高雄市屏東縣宜蘭縣花蓮縣臺東縣澎湖縣金門縣連江縣']
district = [(n.replace('台', '臺'), g) for n, g in areas.rows if re.fullmatch(r'\S{1,4}[區鄉鎮市]', n)]
district = [(n, g) for n, g in district if n not in {c for c, _ in county}]
trees = [(STRtree([g for _, g in rows]), rows) for rows in (county, district)]
def find(tree_rows, p):
    tree, rows = tree_rows
    hits = [rows[i] for i in tree.query(p, predicate='within')]
    return min(hits, key=lambda r: r[1].area)[0] if hits else None
# Counties with far-off islands can be incomplete in the extract; their districts still are complete, so use those.
FALLBACK = {'高雄市': '楠梓區 左營區 鼓山區 三民區 鹽埕區 前金區 新興區 苓雅區 前鎮區 旗津區 小港區 鳳山區 林園區 大寮區 大樹區 大社區 仁武區 鳥松區 岡山區 橋頭區 燕巢區 田寮區 阿蓮區 路竹區 湖內區 茄萣區 永安區 彌陀區 梓官區 旗山區 美濃區 六龜區 甲仙區 杉林區 內門區 茂林區 桃源區 那瑪夏區', '連江縣': '南竿鄉 北竿鄉 莒光鄉 東引鄉'}
missing = {d: c for c, ds in FALLBACK.items() if c not in {n for n, _ in county} for d in ds.split()}
# Boundaries for scripts/stores/open_places.py, simplified to about 20 m.
json.dump({'county': [(n, g.simplify(0.0002).wkb_hex) for n, g in county], 'district': [(n, g.simplify(0.0002).wkb_hex) for n, g in district], 'missing': missing}, open('.cache/areas.json', 'w', encoding='utf8'), ensure_ascii=False)
# Middle of each district: used to sort shops without a map point by rough distance.
centres = {}
for n, g in district:
    q = g.representative_point(); c = next((k for k, w in county if w.contains(q)), None) or missing.get(n)
    if c: centres[c + n] = [round(q.y, 3), round(q.x, 3)]
if len(centres) > 300: json.dump(dict(sorted(centres.items())), open('src/data/generated/districts.json', 'w', encoding='utf8'), ensure_ascii=False)
shops = Shops(); shops.apply_file(src, locations=True)
rows = []
for r in shops.rows:
    p = Point(r['lon'], r['lat']); r['city'] = find(trees[0], p); r['district'] = find(trees[1], p)
    r['city'] = r['city'] or missing.get(r['district'])
    if r['city']: rows.append(r)
json.dump(rows, open(out, 'w', encoding='utf8'), ensure_ascii=False)
print(json.dumps(dict(counties=len({n for n, _ in county}), districts=len({n for n, _ in district}), shops=len(rows), no_district=sum(not r['district'] for r in rows))))
