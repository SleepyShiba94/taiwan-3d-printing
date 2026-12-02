"""One-off: merge Tech-Lead-verified findings from research/A3_ownership_origin.md (R3, partial run).
Every quote below was found verbatim by a mechanical check of the downloaded source text on 2026-12-02.
Codex errors caught and NOT merged: the SUNLU controller's name was mis-transcribed (and individuals are not named here
anyway); 70.00% is of shares, not voting rights; eSUN's CQM certificate PDF still returns 404 (origin stays unknown);
pages that could not be re-read (36Kr, colorFabb support, GEEETECH, Overture contact, Bambu PSTI) are not cited.
"""
import yaml

D = '2026-12-02'
def S(url, title, quote=None, publisher=None):
    s = {'url': url, 'title': title, 'accessed': D}
    if publisher: s['publisher'] = publisher
    if quote: s['quote'] = quote
    return s
def F(value, evidence, sources, note=None):
    f = {'value': value, 'evidence': evidence, 'sources': sources}
    if note: f['note'] = note
    return f

SZSE = 'https://reportdocs.static.szse.cn/UpFiles/rasinfodisc1/202606/RAS_202606_2219057E7AFF9808D74B789BC1B753A1B96BCD.pdf'
SZSE_T = '安徽三綠科技股份有限公司 首次公開發行股票並在創業板上市招股說明書（申報稿）'
SZSE_P = '深圳證券交易所'
HKEX = 'https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0520/2026052000023.pdf'
HKEX_T = 'Shenzhen Creality 3D Technology Co., Ltd. — Prospectus（招股書）'
HKEX_P = '香港交易所 HKEXnews'
BAMBU_WP = 'https://cdn1.bambulab.com/trust-center/file/Security-White-Paper%28en%29.pdf'
HK_CR = 'https://www.cr.gov.hk/docs/wrpt/RNC063_2021.10.04-2021.10.10.pdf'

def update(b):
    i = b['id']
    if i == 'sunlu':
        b['summary'] = '安徽三綠科技股份有限公司的線材品牌（集團另有 JAYO 等品牌）；深交所招股說明書申報稿揭露其在安徽蕪湖、廣東中山與越南的生產基地。'
        b['company'] = F({'legal_name': '安徽三綠科技股份有限公司（Anhui Sunlu Technology Co., Ltd.）', 'location': '中國安徽蕪湖'}, 'verified',
            [S(SZSE, SZSE_T, '安徽三绿科技股份有限公司 Anhui Sunlu Technology Co., Ltd. （安徽省芜湖市繁昌区经济开发区春谷 3D 打印产业园）', SZSE_P)],
            '原資料列的珠海三綠實業是集團子公司之一；申報稿的發行人為安徽三綠。申報稿是上市申請文件，尚非已核准上市。')
        b['parent'] = F('實際控制人為一名自然人（公司董事長），合計控制 70.00% 股份', 'verified',
            [S(SZSE, SZSE_T, '合计控制公司 70.00%的股份', SZSE_P)], '依申報稿揭露的股權結構；本站不列個人姓名。')
        b['manufacturing'] = F(['CN', 'VN'], 'verified',
            [S(SZSE, SZSE_T, '公司在安徽芜湖、广东中山及越南布局规模化生产基地', SZSE_P)],
            '上市申請文件揭露的集團生產基地；未逐一對應每個商品的產地。')
        b['hq_country'] = F('CN', 'verified', [S(SZSE, SZSE_T, '安徽三绿科技股份有限公司 Anhui Sunlu Technology Co., Ltd.', SZSE_P)])
    if i == 'jayo':
        b['summary'] = 'JAYO 是安徽三綠科技（SUNLU 的發行人公司）的自有品牌之一；官方聯絡頁另列香港公司 JAYO INTERNATIONAL HOLDING。'
        b['parent'] = F('安徽三綠科技股份有限公司（與 SUNLU 同一集團）', 'verified',
            [S(SZSE, SZSE_T, '公司拥有“SUNLU 三绿”“JAYO”“INSLOGIC”等自有品牌', SZSE_P)],
            '深交所招股說明書申報稿將 JAYO 列為發行人的自有品牌。')
        m = b['manufacturing']
        m['note'] = ((m.get('note') or '') + ' 集團申報稿揭露的生產基地在安徽蕪湖、廣東中山與越南，但未逐一對應 JAYO 商品。').strip()
    if i == 'creality':
        b['summary'] = '港交所上市的深圳市創想三維科技股份有限公司的線材；招股書稱多數產品（含大部分耗材）在惠州、武漢、深圳自有工廠生產。'
        b['company'] = F({'legal_name': '深圳市創想三維科技股份有限公司（Shenzhen Creality 3D Technology Co., Ltd.）', 'location': '中國深圳'}, 'verified',
            [S(HKEX, HKEX_T, 'Shenzhen Creality 3D Technology Co., Ltd.', HKEX_P)],
            '港交所招股書的發行人。原資料列的香港公司是官方商店條款的締約方，不是集團母公司。')
        b['parent'] = F('港交所上市公司；控股股東集團於全球發售後合計控制約 69.2% 表決權', 'verified',
            [S(HKEX, HKEX_T, 'our Controlling Shareholders will control approximately 69.2% of the voting rights at our general meetings', HKEX_P)],
            '控股股東為創辦團隊成員及其持股平台；本站不列個人姓名。')
        b['manufacturing'] = F(['CN'], 'verified',
            [S(HKEX, HKEX_T, 'we manufactured the majority of our products with our own manufacturing facilities, located in Huizhou, Wuhan and Shenzhen', HKEX_P),
             S(HKEX, HKEX_T, 'we manufactured our 3D printers, laser engravers, accessories and most of the 3D printing consumables in-house', HKEX_P)],
            '招股書稱大部分耗材自製，部分結構件與電子零件加工外包；未揭露每款線材的產地。')
        b['hq_country'] = F('CN', 'verified', [S(HKEX, HKEX_T, 'Shenzhen Creality 3D Technology Co., Ltd.', HKEX_P)])
    if i == 'bambu-lab':
        b['hq_country'] = F('CN', 'verified',
            [S(BAMBU_WP, 'Bambu Lab Security White Paper', 'headquartered in Shenzhen, China', 'Bambu Lab')],
            '品牌官方白皮書所述總部；另有上海研發中心與美國 Austin 辦公室。')
        c = b['company']
        c['value']['location'] = '香港（2021-10-06 於香港公司註冊處登記，公司編號 3090952）'
        c['sources'] = c['sources'] + [S(HK_CR, '香港公司註冊處 — 新成立／註冊公司一覽（2021-10-04 至 10-10）', 'BAMBULAB LIMITED', '香港公司註冊處')]
        c['note'] = '香港公司是中國大陸以外地區的條款締約方，不代表它是最終母公司；最終股權未查到可靠資料。'
    if i == 'polymaker':
        b['company'] = F({'legal_name': 'JF Polymers (Suzhou) Co., Ltd.', 'location': '中國江蘇常熟'}, 'verified',
            [S('https://polymaker.com/wp-content/tech-docs/PolyMax_%20PETG-ESD_SDS_US_EN.pdf', 'Polymaker PolyMax PETG-ESD Safety Data Sheet', 'Supplier(Manufacturer): JF Polymers (Suzhou) Co., Ltd.', 'Polymaker')],
            '品牌官方安全資料表所列的供應商（製造商）。是否為集團最上層法人未查到。')
        m = b['manufacturing']
        m['sources'] = m['sources'] + [S('https://polymaker.com/about-polymaker/', 'About Polymaker', 'Changshu (China) Corporate Headquarter, R&amp;D and Production'.replace('&amp;', '&'), 'Polymaker')]
    if i == 'anycubic':
        b['hq_country']['note'] = '這是官方商店條款所列締約法律實體（香港公司）的所在地，不等於集團總部；集團總部未查到可靠資料。'
    return b

class Dumper(yaml.SafeDumper):
    def ignore_aliases(self, d): return True
p = 'src/data/brands.yaml'
text = open(p, encoding='utf-8').read(); head = text.split('\n', 1)[0]
data = [update(b) for b in yaml.safe_load(text)]
with open(p, 'w', encoding='utf-8', newline='\n') as f:
    f.write(head + '\n'); yaml.dump(data, f, Dumper=Dumper, allow_unicode=True, sort_keys=False, width=200)
print('merged')
