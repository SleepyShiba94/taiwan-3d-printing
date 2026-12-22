"""Collects official logos for brands, chains and shops that have their own website, once per website.

Sources, in this order: the Open Filament Database (brand files collected by its community), then the organisation's own website
(schema.org logo, the logo image in the page header, its app icon). Nothing is drawn or generated. No official logo -> the site shows initials.
Writes public/logos/*.webp|svg and src/data/generated/logos.json (source, date and usage note for every file).
Usage: python scripts/fetch_logos.py [--all] [--limit N]     needs: pip install pillow pyyaml
Entries younger than 80 days are kept unless --all. A site that fails keeps its old logo for three runs, then loses it.
"""
import argparse, datetime, hashlib, html, io, json, os, re, socket, ssl, sys, urllib.parse, urllib.request, urllib.robotparser
from concurrent.futures import ThreadPoolExecutor
import yaml
from PIL import Image

UA = 'TW3DPInfoBot/1.0 (+https://sleepyshiba94.github.io/taiwan-3d-printing/about/)'
OUT = 'src/data/generated/logos.json'; DIR = 'public/logos'; TODAY = datetime.date.today().isoformat()
# Pages on these hosts belong to a platform, so their logo is the platform's, not the shop's. Social sites also forbid automated reading.
SHARED = re.compile(r'facebook|instagram|shopee|ruten|yahoo|google|goo\.gl|line\.me|lin\.ee|pixnet|blogspot|shop2000|t\.me$|streetvoice|blogger|weebly|wixsite|wordpress\.com|business\.site|taobao|tmall|1688|momoshop|pchome|pcstore|104\.com|1111\.com|youtube|linktr|portaly|bio\.site|webnode|xuite|yam\.com|hipage|web66|twcert|github|aliexpress|amazon|rakuten|so-net|hinet\.net|myweb|meepshop|\.waca\.|shopline|cyberbiz|91app|foodpanda|ubereats|iyp|yellowpage|tw\.bid|mapquest|foursquare|wikipedia|thingiverse|books\.com|etsy|ebay|alibaba|made-in|twtrade|taiwantrade|b2b|kktix|accupass')
NOT_THE_LOGO = re.compile(r'facebook|fb[-_.]|instagram|\bline|youtube|twitter|visa|master|jcb|paypal|payment|pay[-_]|footer|partner|client|customer|sponsor|cert|iso|sgs|award|brand[s_-]|brands|member|cart|search|menu|loading|blank|spacer|google|apple[-_]?pay|app-?store|qr|weixin|wechat|flag|lang|default[-_]?logo|cyberbiz|shopline|waca|91app|easystore|shopify-?logo|wix|godaddy|parking|sedo|dan\.com', re.I)
ctx = ssl.create_default_context()

def get(url, limit=3_000_000, timeout=14):
    p = urllib.parse.urlsplit(url); url = urllib.parse.urlunsplit((p.scheme, p.netloc.encode('idna').decode(), urllib.parse.quote(p.path, safe='/%:@!$&\'()*+,;=~-._'), urllib.parse.quote(p.query, safe='=&%/:?+,;@~-._'), ''))
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*', 'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.6'}), timeout=timeout, context=ctx) as r: return r.read(limit), r.geturl(), r.headers.get('content-type', '')
def host(u):
    h = (urllib.parse.urlsplit(u or '').hostname or '').lower(); return re.sub(r'^www\.', '', h)
def base(h): parts = h.split('.'); return '.'.join(parts[-3:] if len(parts) > 2 and re.fullmatch(r'com|org|net|idv|co|gov|edu', parts[-2]) else parts[-2:])

def robots(home):
    rp = urllib.robotparser.RobotFileParser()
    try: body, _, ct = get(urllib.parse.urljoin(home, '/robots.txt'), 200_000, 8); rp.parse(body.decode('utf8', 'ignore').splitlines() if 'html' not in ct else [])
    except urllib.error.HTTPError as e:
        if e.code in (401, 403): return None
        rp.parse([])
    except Exception: rp.parse([])
    return rp

def attrs(tag): return {k.lower(): html.unescape(v1 or v2 or v3) for k, v1, v2, v3 in re.findall(r'([\w:-]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', tag)}
WORDS = r'五金百貨|五金行?|百貨|水電|建材|材料|企業社?|工業社?|實業社?|專賣店?|專門店|工具|油漆|電料|電子|模型|玩具|文具|塑膠|螺絲|手工藝|手藝|包裝|包材|化工|原料|紙器|軸承|彈簧|橡膠|壓克力|鋁業|鋁材|美術|用品|股份|有限|公司|門市|雷射|切割|雕刻|3D|列印|台灣|臺灣|塗料|鋼材|[行店社館坊]$'
def own_words(name):
    """What must be readable on a website before its logo is used for this shop: 南一電子 -> 南一; Light Way -> lightway."""
    n = re.sub(r'[（(【].*?[)）】]', ' ', name); han = re.sub(WORDS, ' ', n); out = [w for w in re.findall(r'[\u4e00-\u9fff]{2,}', han)]; latin = re.sub(r'[^a-z0-9]', '', ' '.join(re.findall(r'[A-Za-z][A-Za-z0-9&. -]{2,}', n)).lower())
    if not out: out = re.findall(r'[\u4e00-\u9fff]{3,}', n)
    return out[:1], latin if len(latin) > 3 else ''
def names_it(page, name):
    han, latin = own_words(name); text = html.unescape(re.sub(r'\s+', '', page)).replace('台', '臺')
    return any(w.replace('台', '臺')[:4] in text for w in han) or bool(latin) and latin in re.sub(r'[^a-z0-9]', '', re.sub(r'<[^>]+>', ' ', page).lower())

def candidates(page, url):
    out = []; core = re.sub(r'[^a-z0-9]', '', base(host(url)).split('.')[0]); end = re.search(r'</header>|</nav>', page, re.I); top = end.end() if end else 0
    for block in re.findall(r'<script[^>]*ld\+json[^>]*>(.*?)</script>', page, re.S | re.I):
        for m in re.finditer(r'"logo"\s*:\s*(?:\{[^{}]*?"(?:url|contentUrl)"\s*:\s*)?"([^"]+)"', block): out.append((m.group(1).replace('\\/', '/'), 'schema.org logo'))
    head = page[:int(len(page) * .6) + 20000]
    imgs = [(m.start(), attrs(m.group(0))) for m in re.finditer(r'<img\b[^>]*>', head, re.I)]
    for at, a in imgs:
        src = next((a[k] for k in ('data-src', 'data-original', 'data-lazy-src', 'src') if a.get(k) and not a[k].startswith('data:')), None)
        if not src and a.get('srcset'): src = a['srcset'].split()[0]
        around = head[max(0, at - 260):at]; mark = ' '.join([src or '', a.get('class', ''), a.get('id', ''), a.get('alt', '')])
        # Only the site's own logo: in the page header, linked to the home page, or named after the site. Customers' and partners' logos sit further down.
        link = re.findall(r'<a\b[^>]*href\s*=\s*["\']?([^"\'\s>]*)|(</a>)', around, re.I); home = bool(link) and not link[-1][1] and urllib.parse.urljoin(url, link[-1][0]).split('#')[0].split('?')[0].rstrip('/') in {url.split('?')[0].rstrip('/'), urllib.parse.urljoin(url, '/').rstrip('/')} | {urllib.parse.urljoin(url, f'/{x}').rstrip('/') for x in ('index.php', 'index.html', 'index.asp', 'index.aspx', 'zh', 'tw', 'zh-tw', 'zh-TW', 'home')}
        own = at < top or home or (len(core) > 3 and core in re.sub(r'[^a-z0-9]', '', (src or '').split('/')[-1].lower()))
        if src and own and (re.search(r'logo', mark, re.I) or re.search(r'(?:class|id)\s*=\s*["\'][^"\']*logo[^"\']*["\'][^<]*(?:<a\b[^>]*>\s*(?:<\w+[^>]*>\s*)?)?$', around, re.I)) and not NOT_THE_LOGO.search(mark.replace('logo', '')) : out.append((src, 'header logo'))
    icons = []
    for t in re.findall(r'<link\b[^>]*>', page, re.I):
        a = attrs(t); rel = a.get('rel', '').lower()
        if 'icon' in rel and a.get('href') and 'mask' not in rel:
            size = max([int(x) for x in re.findall(r'\d+', a.get('sizes', ''))] or [180 if 'apple' in rel else 0]); icons.append((('svg' in a['href'].lower()) * 1000 + size, a['href']))
    out += [(h, 'site icon') for _, h in sorted(icons, reverse=True)[:3]]
    seen = []; [seen.append((urllib.parse.urljoin(url, s.strip()), k)) for s, k in out if not NOT_THE_LOGO.search(s.split('/')[-1])]
    return list(dict.fromkeys(seen))[:7]

def encode(data, kind):
    """-> (bytes, extension, width, height, needs dark background) or None when the picture is not usable as a logo."""
    if data[:300].lstrip()[:1] == b'<' and b'<svg' in data[:3000]:
        t = data.decode('utf8', 'ignore'); t = t[t.index('<svg'):]
        if len(t) > 30_000 or re.search(r'<script|<foreignObject|\son\w+=|<image|(?:href|src)\s*=\s*["\'](?!#)|@import|url\((?!["\']?#)', t, re.I): return None
        vb = re.search(r'viewBox\s*=\s*["\']\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)', t); wh = [re.search(rf'<svg[^>]*?\s{k}\s*=\s*["\']([\d.]+)(?:px)?["\']', t) for k in ('width', 'height')]
        w, h = (float(vb.group(1)), float(vb.group(2))) if vb else (float(wh[0].group(1)), float(wh[1].group(1))) if all(wh) else (0, 0)
        if not w or not h or w / h > 9 or h / w > 3 or 'currentColor' in t and 'color=' not in t and not re.search('#', t): return None
        if not vb: t = t.replace('<svg', f'<svg viewBox="0 0 {w:g} {h:g}"', 1)
        colors = {c.lower() for c in re.findall(r'(?:fill|stroke|stop-color)\s*[:=]\s*["\']?\s*(#[0-9a-f]{3,8}|white|black|rgb[^)]*\))', t, re.I)}
        white = bool(colors) and all(re.fullmatch(r'#f[0-9a-f]?f?[0-9a-f]?f?[0-9a-f]?|#fff(?:fff)?|white|rgb\(25\d.*', c) for c in colors)
        if 'xmlns=' not in t[:t.index('>')]: t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"', 1)
        return t.encode(), 'svg', round(w), round(h), white
    try: im = Image.open(io.BytesIO(data)); im.seek(0); im.load()
    except Exception: return None
    if im.format == 'ICO': im = im.ico.getimage(max(im.ico.sizes()))
    im = im.convert('RGBA'); alpha = im.getchannel('A'); box = alpha.point(lambda v: 255 if v > 12 else 0).getbbox()
    if not box: return None
    im = im.crop(box); w, h = im.size
    if min(im.getchannel('A').resize((40, 40)).get_flattened_data()) > 250: # opaque: trim a plain white border
        g = im.convert('L').point(lambda v: 0 if v > 246 else 255); b = g.getbbox()
        if not b: return None
        im = im.crop(b); w, h = im.size
    if max(w, h) < 56 or min(w, h) < 14 or w / h > 9 or h / w > 2.6 or w * h > 25_000_000: return None
    if kind == 'site icon' and max(w, h) < 64: return None
    small = im.resize((48, 48)); px = [p for p in small.get_flattened_data() if p[3] > 90]
    if not px: return None
    lum = [(.3 * r + .59 * g + .11 * b) for r, g, b, _ in px]; see_through = len(px) < 48 * 48 * .97; white = see_through and sum(v > 225 for v in lum) > len(lum) * .45
    if not see_through and max(lum) - min(lum) < 18: return None # one flat colour
    if not see_through and w / h > 1.2 and len({(r >> 4, g >> 4, b >> 4) for r, g, b, _ in px}) > 420: return None # a photo or banner, not a logo
    im.thumbnail((240, 96), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=86, method=6); return b.getvalue(), 'webp', *im.size, white

def from_site(site, names):
    home = site if '://' in site else f'https://{site}'; rp = robots(home)
    if rp is None or not rp.can_fetch(UA, home): return dict(error='robots.txt 不允許')
    try: body, url, ct = get(home)
    except urllib.error.URLError as e:
        if isinstance(getattr(e, 'reason', None), socket.gaierror): return dict(error='網域不存在')
        return dict(error=f'網站無法開啟（{getattr(e, "code", "連線失敗")}）')
    except Exception as e: return dict(error=f'網站無法開啟（{type(e).__name__}{getattr(e, "code", "")}）')
    if base(host(url)) != base(host(home)): return dict(error=f'網址轉到別的網站 {host(url)}')
    enc = (re.search(rb'charset=["\']?([\w-]+)', body[:3000]) or [0, b'utf-8'])[1].decode(); page = body.decode({'big5': 'cp950'}.get(enc.lower(), enc) if enc.lower() not in ('utf8',) else 'utf8', 'ignore') if True else ''
    if len(re.findall(r'竞技|博彩|娱乐城|娛樂城|体育投注|彩票|百家樂|百家乐|casino|slot gacor|situs|togel|成人影片|無碼|av在线', page, re.I)) >= 3: return dict(error='網址已被無關網站使用')
    if re.search(r'domain (?:is )?for sale|網域.{0,6}(?:出售|停放)|parked|This domain', page[:6000], re.I): return dict(error='網域已停用')
    for src, kind in candidates(page, url):
        if not src.startswith('http') or SHARED.search(host(src)) and 'cdn' not in src and 'storage' not in src and 'google' not in host(src) or not rp.can_fetch(UA, src) and host(src) == host(url): continue
        try: data, _, _ = get(src, 4_000_000, 12)
        except Exception: continue
        if any(x in src for x in RULES['reject']): continue
        done = encode(data, kind)
        if done: return dict(done=done, source=src, page=url, method=kind, named=[i for i, n in names.items() if names_it(page, n)])
    return dict(error='官網沒有可用的標誌圖檔')

def targets():
    """website host -> ids that share it; brand ids get their Open Filament Database file when there is one."""
    y = lambda f: yaml.safe_load(open(f'src/data/{f}.yaml', encoding='utf8')) or []; j = lambda f: json.load(open(f'src/data/generated/{f}.json', encoding='utf8')); t = {}
    db = j('filament-db'); keys = {b['id']: b['key'] for b in db['brands']}
    def add(site, ident, ofd=None, name=None):
        h = host(site)
        if not h: return
        e = t.setdefault(h, dict(site=site, ids=[], names={}, ofd=None, shared=bool(SHARED.search(h)) and (urllib.parse.urlsplit(site).path.strip('/') != '' or not ident.startswith('vendor')))); e['ids'].append(ident); e['names'].update({ident: name} if name else {}); e['ofd'] = e['ofd'] or ofd
    for b in y('brands') + y('brands-basic') + db['brands']: add(b['website'], f"brand:{b['id']}", keys.get(b['id'], b['id'].replace('-', '_')))
    for b in y('printer-brands'): add(b['website'], f"printer:{b['id']}")
    for v in y('vendors'): add(v['url'], f"vendor:{v['id']}")
    for s in j('stores')['stores']:
        if s.get('website'): 
            if not s.get('chain'): add(s['website'], f"shop:{s['id']}", name=s['name'])
            elif f"chain:{s['chain']}" not in RULES['official'] and s['origin'] in ('official', 'curated'): add(s['website'], f"chain:{s['chain']}")
    for c, s in RULES['official'].items(): add(s, c)
    # A picture a person picked on the owner's website goes before anything found automatically.
    for ident, (image, page) in RULES['image'].items():
        for e in t.values(): e['ids'] = [i for i in e['ids'] if i != ident]; e['names'].pop(ident, None)
        t['image:' + ident] = dict(site=page, ids=[ident], names={}, ofd=None, shared=False, image=image)
    return {h: e for h, e in t.items() if e['ids']}

RULES = yaml.safe_load(open('src/data/logo-sites.yaml', encoding='utf8'))
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--all', action='store_true'); ap.add_argument('--limit', type=int, default=10**6); ap.add_argument('--only'); o = ap.parse_args()
    os.makedirs(DIR, exist_ok=True); old = json.load(open(OUT, encoding='utf8')) if os.path.exists(OUT) else dict(items={}, missing={}); items, missing = old['items'], old['missing']; t = targets(); tree = {}
    try: tree = {p['path'].split('/')[1]: p['path'] for p in json.loads(get('https://api.github.com/repos/SimplyPrint/open-filament-database/git/trees/main?recursive=1', 60_000_000, 90)[0])['tree'] if re.fullmatch(r'data/[^/]+/logo\.\w+', p['path'])}
    except Exception as e: print('open filament database not read:', e)
    age = lambda d: (datetime.date.today() - datetime.date.fromisoformat(d)).days
    for h in [h for h in items if h not in t]: items.pop(h) # no entry uses it any more
    todo = [h for h, e in t.items() if (o.all or not (h in items and age(items[h]['accessed']) < 80 and os.path.exists(f"{DIR}/{items[h]['file']}")) and not (h in missing and age(missing[h]['tried']) < 25)) and (not o.only or o.only in h)][:o.limit]
    def work(h):
        if t[h].get('image'):
            try: done = encode(get(t[h]['image'])[0], 'picked')
            except Exception as x: return h, dict(error=f'網站無法開啟（{type(x).__name__}）')
            return h, dict(done=done, source=t[h]['image'], page=t[h]['site'], method='Open Filament Database' if 'open-filament-database' in t[h]['image'] else 'picked by a person') if done else dict(error='官網沒有可用的標誌圖檔')
        if h in RULES['none']: return h, dict(error='人工檢查後不採用')
        kin = {(own_words(n)[0] or [own_words(n)[1]])[0][:2] for n in t[h]['names'].values()}
        if len(kin) > 1 and not any(not i.startswith('shop:') for i in t[h]['ids']): return h, dict(error='多家不同的店共用這個網址（經銷名單或平台）')
        e = t[h]; path = tree.get(e['ofd'] or '')
        if path:
            u = f'https://raw.githubusercontent.com/SimplyPrint/open-filament-database/main/{path}'
            try:
                done = encode(get(u)[0], 'database')
                if done: return h, dict(done=done, source=u, page='https://github.com/SimplyPrint/open-filament-database', method='Open Filament Database')
            except Exception: pass
        if e['shared']: return h, dict(error='只有平台頁面，沒有自己的網站')
        try: return h, from_site(e['site'], {} if len(kin) > 1 else e['names'])
        except Exception as x: return h, dict(error=f'{type(x).__name__}')
    with ThreadPoolExecutor(20) as ex: results = list(ex.map(work, todo))
    # The same picture on three unrelated websites is a template's or a platform's logo.
    sums = {}
    for h, r in results:
        if 'done' in r: sums.setdefault(hashlib.sha1(r['done'][0]).hexdigest(), set()).add(base(h))
    for h, r in results:
        if 'done' in r and len(sums[hashlib.sha1(r['done'][0]).hexdigest()]) >= 3: r = dict(error='圖檔是架站平台的預設圖')
        if 'done' in r:
            data, ext, w, hh, dark = r['done']; name = f"{hashlib.sha1(data).hexdigest()[:12]}.{ext}"; open(f'{DIR}/{name}', 'wb').write(data)
            items[h] = {k: v for k, v in dict(file=name, w=w, h=hh, dark=dark or None, source=r['source'], page=r['page'], method=r['method'], accessed=TODAY, named=r.get('named')).items() if v is not None}; missing.pop(h, None)
        elif h in items and '無法開啟' in r['error'] and items[h].get('failed', 0) < 2: items[h]['failed'] = items[h].get('failed', 0) + 1
        else: items.pop(h, None); missing[h] = dict(why=r['error'], tried=TODAY)
    # Dead and taken-over addresses are remembered for half a year: build-stores.mjs removes them, so they no longer appear among the targets.
    for h in [h for h in missing if h not in t and not (re.search('網域|無關網站', missing[h]['why']) and age(missing[h]['tried']) < 180)]: missing.pop(h)
    ids = {i: h for h in items for i in t[h]['ids'] if not i.startswith('shop:') or i in (items[h].get('named') or []) or ('named' not in items[h] and old.get('ids', {}).get(i) == h)} # a shop may link to its supplier's or landlord's website; that logo is not the shop's
    for i in items.values(): i.pop('named', None)
    unused = [h for h in items if h not in ids.values()]
    for h in unused: items.pop(h); missing[h] = dict(why='網站上找不到店名，不確定是不是這家店的標誌', tried=TODAY)
    used = {i['file'] for i in items.values()}
    for f in os.listdir(DIR):
        if f not in used: os.remove(f'{DIR}/{f}')
    json.dump(dict(updated=TODAY, note='標誌的商標權屬各品牌與店家所有，只用於辨識，不代表合作或背書；權利人要求時移除。', items=dict(sorted(items.items())), missing=dict(sorted(missing.items())), ids=dict(sorted(ids.items()))), open(OUT, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
    kinds = {}
    for e in t.values():
        for i in set(e['ids']): kinds.setdefault(i.split(':')[0], [0, 0])[1] += 1
    for i in ids: kinds[i.split(':')[0]][0] += 1
    why = {}
    for m in missing.values(): why[re.sub(r'（.*|\s.*', '', m['why'])] = why.get(re.sub(r'（.*|\s.*', '', m['why']), 0) + 1
    print(json.dumps(dict(websites=len(t), tried=len(todo), logos=len(items), files=len(used), bytes=sum(os.path.getsize(f'{DIR}/{f}') for f in used), covered={k: f'{a}/{b}' for k, (a, b) in kinds.items()}, missing=why), ensure_ascii=False, indent=1))
main()
