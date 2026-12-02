"""One-off: merge Tech-Lead-verified brands from research/A2_more_tw_brands.md into src/data/brands.yaml,
and correct QTS manufacturing (homepage states 台灣製造). Kept for traceability.
Every quote below was re-read by the Tech Lead on 2026-12-02; registry data from the GCIS open-data API.
Held back: 明燿線材 (tw-3dp.com returned HTTP 520, so the brand→company link could not be re-checked).
"""
import yaml

D = '2026-12-02'
GCIS_URL = 'https://data.gcis.nat.gov.tw/od/data/api/5F64D864-61CB-4D0D-8AD9-492047CC1EA6?$format=json&$filter=Business_Accounting_NO%20eq%20{no}&$skip=0&$top=1'

def S(url, title, quote=None, publisher=None):
    s = {'url': url, 'title': title, 'accessed': D}
    if publisher: s['publisher'] = publisher
    if quote: s['quote'] = quote
    return s
def GCIS(no, name):
    return S(GCIS_URL.format(no=no), f'經濟部商工行政資料開放平臺 — 公司登記基本資料（{name}，統一編號 {no}）', f'{name}｜核准設立', '經濟部商業發展署')
def F(value, evidence, sources=(), note=None):
    f = {'value': value, 'evidence': evidence, 'sources': list(sources)}
    if note: f['note'] = note
    return f
U = lambda note: F(None, 'unknown', [], note)
NO_PARENT = U('官方頁未明述母公司或最終所有權。')

def brand(id, name, name_zh, website, summary, company, manufacturing, hq, materials, channels, notes=None):
    b = {'id': id, 'name': name}
    if name_zh: b['name_zh'] = name_zh
    b.update({'website': website, 'segment': 'tw-company', 'summary': summary, 'company': company, 'parent': NO_PARENT,
              'manufacturing': manufacturing, 'hq_country': hq, 'materials': materials, 'tw_channels': channels})
    if notes: b['notes'] = notes
    b['last_verified'] = D
    return b
def reg_company(no, name, location, extra_src):
    return F({'legal_name': name, 'registry_id': no, 'location': location}, 'verified', [GCIS(no, name), extra_src])
def hq_tw(no, name):
    return F('TW', 'verified', [GCIS(no, name)])
def CH(name, url, kind, src):
    return {'name': name, 'url': url, 'kind': kind, 'sources': [src]}

bf_home = S('https://www.botfeeder.com.tw/', 'BotFeeder 官方網站')
cm_home = S('https://www.colormatrix3d.tw/', 'Color Matrix 彩家科技官方網站')
cm_shop = S('https://www.colormatrix3d.tw/collections/%E7%B7%9A%E6%9D%90', '線材－Color Matrix 彩家科技')
ping_pla = S('https://ping3dp.waca.ec/product/detail/1564661', 'PING Super PLA 1kg－PING 官方商店')
ping_cat = S('https://ping3dp.waca.ec/category/139107', 'PING 3D 列印線材分類')
ms_about = S('https://www.mastech3d.com/about', '關於達億－Mastech 達億 3D 列印')
ms_fil = S('https://www.mastech3d.com/3d-printing-filament', '3D 列印線材－Mastech 達億 3D 列印', '達億販售自有的 PLA+ PRO 系列')
ph_pla = S('https://phrozen3d.com.tw/products/fdm-filament-standard-pla-tough', 'Phrozen 韌性 PLA 3D 列印線材－普羅森科技')
ph_cat = S('https://phrozen3d.com.tw/collections/filaments', 'FDM 3D 列印線材－Phrozen')
pc_home = S('https://pancolourink.com/', 'Pancolour 磐采官方網站', 'Tax ID No.: 16705686')
duino = S('https://www.86duino.com/?lang=zh&page_id=12278', '印匠の糸－86Duino')
iw_home = S('https://iwintech-ddm.com/', 'IWin Tech 艾瑩科技官方網站')
iw_petg = S('https://iwintech-ddm.com/product/%E9%AB%98%E9%9F%8C%E6%80%A7%E3%80%81%E9%AB%98%E5%BC%B7%E5%BA%A6%E3%80%81%E8%80%90%E6%BA%AB%E6%80%A7%E8%89%AF%E5%A5%BD-petg-3d%E5%88%97%E5%8D%B0%E7%B7%9A%E6%9D%901-75mm-1kg/', 'PETG 3D 列印線材 1.75mm 1kg－艾瑩科技')
iw_pa = S('https://iwintech-ddm.com/product/%E8%BC%95%E9%87%8F%E5%8C%96%E5%B0%BC%E9%BE%8Dpa12-3d%E5%88%97%E5%8D%B0%E7%B7%9A%E6%9D%901-75mm-500g-%E5%8E%9F%E8%89%B2%E9%80%8F%E6%98%8E/', 'PA12 3D 列印線材 1.75mm 500g－艾瑩科技')
pw_priv = S('https://www.3dprow.com/pages/privacy', '隱私政策－3DPW 祥貿科技', '54731947')
pw_about = S('https://www.3dprow.com/pages/about-us', '關於 3DPW 祥貿科技', '3DPW是3D Pro. Works之縮寫')

new = [
 brand('botfeeder', 'BotFeeder', None, 'https://www.botfeeder.com.tw/',
   '桃園龜山的領先顏料色母廠股份有限公司的自創線材品牌，官網強調耗材、捲軸到包裝都在台灣生產。',
   reg_company('12273672', '領先顏料色母廠股份有限公司', '桃園市龜山區', S(bf_home['url'], bf_home['title'], '總公司 領先顏料色母廠股份有限公司 33353桃園市龜山區振興路1100號')),
   F(['TW'], 'claim', [S(bf_home['url'], bf_home['title'], '所有產品從耗材、捲軸、真空袋、紙箱皆為台灣生產製造')], '廠商自述，尚未找到獨立的產地驗證。'),
   hq_tw('12273672', '領先顏料色母廠股份有限公司'),
   F(['PLA', 'PETG', 'ABS', 'TPU'], 'claim', [bf_home], '官網另列夜光、反光、抗靜電等特殊線材；柔性線材以 TPU 歸類。'),
   [CH('BotFeeder 官方網站', 'https://www.botfeeder.com.tw/', 'official-store', bf_home),
    CH('3DMart 三帝瑪', 'https://3dmart.com.tw/products/botfeeder-neo-pla-series-175', 'retailer', S('https://3dmart.com.tw/products/botfeeder-neo-pla-series-175', 'BotFeeder Neo PLA 系列 1.75mm－3DMart'))]),
 brand('colormatrix', 'Color Matrix', '彩家科技', 'https://www.colormatrix3d.tw/',
   '臺中的彩家科技有限公司經營的線材品牌，也販售列印機維修零件；官網稱堅持「安全、環保、台灣製造」。',
   reg_company('54882748', '彩家科技有限公司', '臺中市北區', cm_home),
   F(['TW'], 'claim', [S(cm_home['url'], cm_home['title'], '從原料的挑選、生產的過程、到最後包裝的方式,我們都堅持「安全、環保、台灣製造」')], '廠商自述，尚未找到獨立的產地驗證。'),
   hq_tw('54882748', '彩家科技有限公司'),
   F(['PLA', 'PETG', 'PET', 'TPE'], 'claim', [cm_shop]),
   [CH('Color Matrix 官方網店', cm_shop['url'], 'official-store', cm_shop)],
   '登記地為臺中市北區；官網列出的銷售據點在西屯與豐原。'),
 brand('ping', 'PING', None, 'https://ping3dp.waca.ec/',
   '臺中外埔的聯造實業有限公司經營的 3D 列印商店與線材品牌，販售 Super PLA、HF-PLA、PETG、TPE、PVA 等。',
   reg_company('24827240', '聯造實業有限公司', '臺中市外埔區', S(ping_pla['url'], ping_pla['title'], '聯造實業有限公司 統一編號 24827240')),
   U('官方線材分類與 Super PLA 商品頁未見線材產地；商店的「台灣製造」分類指的是列印機，不能套用到線材。'),
   hq_tw('24827240', '聯造實業有限公司'),
   F(['PLA', 'PETG', 'TPE', 'PVA'], 'claim', [ping_cat]),
   [CH('PING 官方商店', ping_cat['url'], 'official-store', ping_cat)]),
 brand('mastech', 'Mastech', '達億', 'https://www.mastech3d.com/',
   '新北市的達億新創有限公司（達億 3D 列印）除代理設備外，也販售自有的 PLA+ PRO 系列線材。',
   reg_company('54288043', '達億新創有限公司', '新北市中和區', S(ms_about['url'], ms_about['title'], '達億3D列印（Mastech，達億新創有限公司）')),
   U('PLA+ PRO 商品頁未列產地；「台灣在地出貨」是出貨地，不是製造地。'),
   hq_tw('54288043', '達億新創有限公司'),
   F(['PLA'], 'claim', [ms_fil], '自有線材為 PLA+ PRO 系列（Basic、Matte、Silk）。'),
   [CH('達億官方網站', ms_fil['url'], 'official-store', ms_fil)],
   '商工登記地址在中和區；官網介紹寫位於新北市三重。'),
 brand('phrozen', 'Phrozen', '普羅森', 'https://phrozen3d.com.tw/',
   '新竹的普羅森科技股份有限公司以光固化列印機聞名，也推出 FDM 列印機與 PLA、ASA 線材。',
   reg_company('45102571', '普羅森科技股份有限公司', '新竹市香山區', ph_pla),
   U('官方線材分類與 PLA 商品頁未列產地；公司有工廠登記也不能證明線材在該廠生產。'),
   hq_tw('45102571', '普羅森科技股份有限公司'),
   F(['PLA', 'ASA'], 'claim', [ph_cat], '含高速 PLA、絲綢 PLA、韌性 PLA。'),
   [CH('Phrozen 官方網站', ph_cat['url'], 'official-store', ph_cat)]),
 brand('pancolour', 'Pancolour', '磐采', 'https://pancolourink.com/',
   '桃園龜山的磐采股份有限公司經營的線材品牌，產品含 PLA、PETG 與碳纖 PETG，主要在官方蝦皮商城販售。',
   reg_company('16705686', '磐采股份有限公司', '桃園市龜山區', pc_home),
   U('研究代理人回報官方蝦皮商城寫有「台灣製造」，但該頁無法以自動方式開啟複核，暫列未查到。'),
   hq_tw('16705686', '磐采股份有限公司'),
   F(None, 'unknown', [], '產品清單在蝦皮商城，本站無法自動複核，暫不列出。'),
   []),
 brand('yinjiang', '印匠の糸', None, 'https://www.86duino.com/?lang=zh&page_id=12278',
   '86Duino 系列旗下的 PLA 線材，官網稱全程台灣生產、原料採用 NatureWorks 4032D。',
   F({'legal_name': 'DMP Electronics INC.', 'location': '新北市（官網英文地址：New Taipei Industrial Park）'}, 'claim',
     [S(duino['url'], duino['title'], 'Wugong 5th Rd., New Taipei Industrial Park,New Taipei City 248020,Taiwan … DMP Electronics INC.')],
     '官網頁尾只列英文公司名；本站未找到能直接對應中文登記名稱與統一編號的官方來源，因此不列統一編號。'),
   F(['TW'], 'claim', [S(duino['url'], duino['title'], '印匠の糸全程台灣生產製造，原料採用美國NatureWorks 4032D')], '廠商自述，尚未找到獨立的產地驗證。'),
   F('TW', 'claim', [duino], '依官網頁尾的台灣地址。'),
   F(['PLA'], 'claim', [duino]),
   [CH('ONION3D', 'https://www.onion3d.com/products/%E5%8D%B0%E5%8C%A0%E7%B3%BBpla1-75mm-3d%E5%88%97%E5%8D%B0%E7%B7%9A%E6%9D%90%E5%9F%BA%E6%9C%AC%E8%89%B2-1kg-%E5%8F%B0%E7%81%A3%E8%A3%BD%E9%80%A0-3d%E8%80%97%E6%9D%90-pla%E7%B7%9A%E6%9D%90', 'retailer',
        S('https://www.onion3d.com/products/%E5%8D%B0%E5%8C%A0%E7%B3%BBpla1-75mm-3d%E5%88%97%E5%8D%B0%E7%B7%9A%E6%9D%90%E5%9F%BA%E6%9C%AC%E8%89%B2-1kg-%E5%8F%B0%E7%81%A3%E8%A3%BD%E9%80%A0-3d%E8%80%97%E6%9D%90-pla%E7%B7%9A%E6%9D%90', '印匠系 PLA 基本色 1kg－ONION3D'))]),
 brand('iwintech', 'IWin Tech', '艾瑩科技', 'https://iwintech-ddm.com/',
   '桃園的艾瑩科技有限公司販售自有標示的 PETG 與 PA12 線材，商品頁稱台灣生產製造。',
   reg_company('54056579', '艾瑩科技有限公司', '桃園市桃園區', iw_home),
   F(['TW'], 'claim', [S(iw_petg['url'], iw_petg['title'], '100%台灣生產製造')], '出自 PETG 商品頁的廠商自述。'),
   hq_tw('54056579', '艾瑩科技有限公司'),
   F(['PETG', 'PA'], 'claim', [iw_petg, iw_pa]),
   [CH('艾瑩科技官方網店', iw_petg['url'], 'official-store', iw_petg)]),
 brand('3dpw', '3DPW', '祥貿科技', 'https://www.3dprow.com/',
   '新北市的祥貿科技企業有限公司（3D Pro. Works）販售列印零件，以及自有標示的 PLA、ABS 線材。',
   reg_company('54731947', '祥貿科技企業有限公司', '新北市永和區', pw_priv),
   U('研究代理人只在蝦皮搜尋結果看到「台灣製造」商品標題，不是可固定引用的商品頁，暫列未查到。'),
   hq_tw('54731947', '祥貿科技企業有限公司'),
   F(['PLA', 'ABS'], 'claim', [pw_about]),
   [CH('3DPW 官方網店', 'https://www.3dprow.com/', 'official-store', pw_about)]),
]

class Dumper(yaml.SafeDumper):
    def ignore_aliases(self, d): return True
p = 'src/data/brands.yaml'
text = open(p, encoding='utf-8').read(); head = text.split('\n', 1)[0]
data = yaml.safe_load(text)
ids = {b['id'] for b in data}
for b in data:
    if b['id'] == 'qts':
        b['manufacturing'] = F(['TW'], 'claim', [S('https://shop.qts.tw/', 'QTS 品測科技官方商店首頁', '從原料到生產，我們堅持台灣製造，嚴格把關每一個環節')],
            '品牌首頁的整體自述（涵蓋樹脂與線材）；PLA 商品頁頁尾只寫「Designed in Taiwan」。尚未找到獨立的產地驗證。')
data += [b for b in new if b['id'] not in ids]
with open(p, 'w', encoding='utf-8', newline='\n') as f:
    f.write(head + '\n'); yaml.dump(data, f, Dumper=Dumper, allow_unicode=True, sort_keys=False, width=200)
print(len(data), 'brands')
