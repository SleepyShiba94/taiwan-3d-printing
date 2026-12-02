"""One-off generator: research/C_parts_suppliers.md §1 + research/B_resources.md §6.1 → src/data/printer-brands.yaml.
Kept for traceability; edit the YAML directly from now on.
"""
import yaml, sys

D = '2026-12-02'
def S(url, title, quote=None):
    s = {'url': url, 'title': title, 'accessed': D}
    if quote: s['quote'] = quote
    return s
def F(value, evidence, sources=(), note=None):
    f = {'value': value, 'evidence': evidence, 'sources': list(sources)}
    if note: f['note'] = note
    return f
def CH(name, url, kind, sources, note=None):
    c = {'name': name, 'url': url, 'kind': kind, 'sources': list(sources)}
    if note: c['note'] = note
    return c

PRUSA_3DM = S('https://www.prusa3d.com/resellers/', 'Prusa Research — Official Resellers', '3DMart / taiwan / baosheng rd., no. 1, 9f-5, 234605 new taipei')
PRUSA_RF = S('https://www.prusa3d.com/resellers/', 'Prusa Research — Official Resellers', 'RealFun Co., Ltd. (睿坊國際有限公司) / taiwan / 2nd floor, no. 335, ruiguang rd., neihu district, taipei city')
DM_REPAIR = S('https://3dmart.com.tw/blogs/news/3dmart-repair-process-2026', '3DMart 三帝瑪保固商品維修流程（2026）')
DM_FAQ = S('https://3dmart.com.tw/pages/answer-3d-printing-service-and-purchase-question', '3DMart 常見問題－3D 列印服務與購買問題')
GUIDE = '經銷資格不等於原廠授權維修；保固內請先找原購買通路並保留發票與序號。'

printers = [
 dict(id='bambu-lab', name='Bambu Lab（拓竹）', website='https://bambulab.com/', official_support_url='https://wiki.bambulab.com/',
  tw_channels=[
   CH('Bambu Lab 官方商店（全球）', 'https://store.bambulab.com', 'official-store', [S('https://forum.bambulab.com/t/psa-impersonation-scams-alert/181260', 'Bambu Lab Forum — PSA: Impersonation Scams Alert')], '官方防詐公告指定的官方商店，並要求消費者以官方 dealer 頁查核經銷商。'),
   CH('3DMart 三帝瑪', 'https://3dmart.com.tw/collections/bambu-lab-3d-printer', 'seller-claimed-agent', [S('https://3dmart.com.tw/collections/bambu-lab-3d-printer', 'Bambu Lab 台灣代理｜拓竹科技 3D 列印機｜三帝瑪')], '店家自稱「Bambu Lab 台灣代理」；本次無法開啟原廠 dealer 頁核對。'),
   CH('達億 3D 列印 Mastech3D', 'https://www.mastech3d.com/bambu-lab', 'seller-claimed-agent', [S('https://www.mastech3d.com/bambu-lab', '達億 3D 列印 — Bambu Lab')], '店家自稱 Bambu Lab 授權銷售並提供台灣售後。'),
  ],
  service=F(None, 'unknown', [S('https://csm.bblcdn.com/hub/57a796c652a64b0fb7a75c41297eb95f.pdf', 'Bambu Lab — 官方使用手冊／支援入口')], '可透過 Bambu Handy 或官方支援系統開 ticket；未在官方資料查到具地址的台灣原廠維修中心。'),
  warranty=F('3DMart 刊載：一般保固內符合條件的零件與工資免費，往返物流由消費者負擔；耗材及人為損壞不在保固內。', 'claim', [DM_REPAIR], '這是台灣店家的條款，不等於原廠全球政策；實際以購買憑證與受理結果為準。')),
 dict(id='prusa', name='Prusa Research', website='https://www.prusa3d.com/', official_support_url='https://help.prusa3d.com/',
  tw_channels=[
   CH('3DMart 三帝瑪', 'https://3dmart.com.tw', 'brand-listed-reseller', [PRUSA_3DM], 'Prusa 官方經銷商名單列出（新北市）。'),
   CH('睿坊國際 RealFun', 'https://www.prusa3d.com/resellers/', 'brand-listed-reseller', [PRUSA_RF], 'Prusa 官方經銷商名單列出（臺北市內湖區）；名單未附網站。'),
  ],
  service=F(None, 'unknown', [PRUSA_3DM], '官方經銷商名單只確認銷售資格，未說明台灣授權維修。維修請先向原購買通路與 Prusa 官方支援確認。'),
  warranty=F('3DMart FAQ 稱其販售的多數品牌列印機提供一年保固，並要求依品牌與機型另行確認。', 'claim', [DM_FAQ], '不能概括成所有 Prusa 機型的原廠政策。')),
 dict(id='creality', name='Creality（創想三維）', website='https://www.creality.com/', official_support_url='https://www.creality.com/after-sales',
  tw_channels=[
   CH('Creality 官方商店（全球）', 'https://www.creality.com', 'official-store', [S('https://www.creality.com/resellers', 'Creality — Find Authorized 3D Printer Dealers')]),
   CH('羽耀科技 FEASUN', 'https://www.feasun3d.com/authorized-distributor/', 'seller-claimed-agent', [S('https://www.feasun3d.com/authorized-distributor/', '羽耀科技 — 原廠代理／認證經銷商')], '店家自稱原廠代理／認證經銷商；本次未在 Creality 官方經銷商查詢頁確認台灣名單。'),
  ],
  service=F(None, 'unknown', [S('https://www.creality.com/after-sales', 'Creality — After-sales')], '官方提供全球線上售後；未查到台灣實體授權維修中心名單。'),
  warranty=F(None, 'unknown', [], '未查到台灣專屬的原廠保固資料。')),
 dict(id='anycubic', name='Anycubic', website='https://www.anycubic.com/', official_support_url='https://www.anycubic.com/zh/SupportCenter',
  tw_channels=[CH('Anycubic 官方商店（全球）', 'https://store.anycubic.com', 'official-store', [S('https://store.anycubic.com/pages/faqs', 'ANYCUBIC — FAQs')])],
  service=F(None, 'unknown', [S('https://www.anycubic.com/zh/SupportCenter', 'Anycubic — Support Center')], '官方有線上支援中心；未查到台灣實體授權維修中心或台灣授權經銷名單。'),
  warranty=F(None, 'unknown', [], '未查到台灣專屬保固資料。')),
 dict(id='elegoo', name='ELEGOO', website='https://www.elegoo.com/',
  tw_channels=[CH('3D 列印基地（通星科技股份有限公司）', 'https://www.3dpbase.com', 'brand-listed-reseller', [S('https://www.elegoo.com/pages/authorized-resellers', 'ELEGOO — Authorized Resellers', '通星科技股份有限公司 (Exclusive Reseller)')], 'ELEGOO 官方授權經銷頁標示為台灣 Exclusive Reseller。')],
  service=F('3D 列印基地公開高雄門市提供 ELEGOO 維修服務。', 'claim', [S('https://www.3dpbase.com/channel/', '通星科技 — 通路與維修據點')], '經銷資格由 ELEGOO 官網確認；各維修項目是否屬原廠授權應另向品牌確認。'),
  warranty=F(None, 'unknown', [], '原廠經銷頁未列台灣專屬保固期限，購買前請向經銷商按機型確認。')),
 dict(id='flashforge', name='Flashforge（閃鑄）', website='https://www.flashforge.com/', official_support_url='https://asia.flashforge.com/zh/pages/after-sales-policy',
  tw_channels=[CH('立體智動精密機器（Solid Smart Precision Machinery）', 'https://www.flashforge.com/pages/distributor/', 'brand-listed-reseller', [S('https://www.flashforge.com/pages/distributor/', 'Flashforge — Distributor', 'Solid Smart Precision Machinery Co., Ltd. / Taiwan(China)')], 'Flashforge 官方經銷頁列出；名單未附台灣商店網址。')],
  service=F('官方亞洲站表示目前提供線上支援而非線下維修；向經銷商購買者應先聯絡經銷商。', 'verified', [S('https://asia.flashforge.com/zh/pages/after-sales-policy', 'Flashforge Asia — After-sales Policy')]),
  warranty=F(None, 'unknown', [], '原廠頁未刊出台灣專屬保固期限。')),
 dict(id='sovol', name='Sovol', website='https://www.sovol3d.com/', official_support_url='https://www.sovol3d.com/pages/help-center',
  tw_channels=[CH('Sovol 官方商店（全球）', 'https://www.sovol3d.com', 'official-store', [S('https://www.sovol3d.com/pages/help-center', 'Sovol — Help Center')], '官方將台灣列入可配送地區；無當地倉庫時可能由中國出貨，進口稅費不含在訂單內。')],
  service=F(None, 'unknown', [], '未查到原廠公開的台灣授權代理或維修名單。'),
  warranty=F('官方刊載 14 天退貨政策；非品質問題的退貨運費由買方負擔。', 'verified', [S('https://www.sovol3d.com/pages/help-center', 'Sovol — Help Center')], '這是退貨政策，不是保固期限；跨境退貨成本須依實際出貨地確認。')),
 dict(id='qidi', name='QIDI', website='https://qidi3d.com/', official_support_url='https://kr.qidi3d.com/pages/warranty-policy-after-sales-support',
  tw_channels=[CH('QIDI 官方商店（全球）', 'https://qidi3d.com', 'official-store', [S('https://us.qidi3d.com/pages/faq', 'QIDI — FAQ')], '官方 FAQ 表示未列出的國家／地區訂單可由中國出貨。')],
  service=F(None, 'unknown', [], '未查到原廠公開的台灣授權代理名單。'),
  warranty=F('官方保固適用於官網、官方直營店與授權經銷商的購買，申請時需提供購買證明。', 'verified', [S('https://kr.qidi3d.com/pages/warranty-policy-after-sales-support', 'QIDI — Warranty Policy｜After-sales Support')], '向非明確授權的賣家購買前，請先確認是否符合保固範圍。')),
 dict(id='snapmaker', name='Snapmaker', website='https://www.snapmaker.com/',
  tw_channels=[
   CH('起點設計 KIDEN DESIGN', 'https://www.kidendesign.com', 'brand-listed-reseller', [S('https://wiki.snapmaker.com/en/Service_Policy/U1_Distributor_List', 'Snapmaker Wiki — U1 Distributor List')], 'Snapmaker 官方 U1 經銷名單列於港台區。'),
   CH('3DMart 三帝瑪', 'https://3dmart.com.tw', 'brand-listed-reseller', [S('https://wiki.snapmaker.com/en/Service_Policy/U1_Distributor_List', 'Snapmaker Wiki — U1 Distributor List')], 'Snapmaker 官方 U1 經銷名單列於港台區。'),
   CH('起城科技', 'https://wiki.snapmaker.com/en/Service_Policy/U1_Distributor_List', 'brand-listed-reseller', [S('https://wiki.snapmaker.com/en/Service_Policy/U1_Distributor_List', 'Snapmaker Wiki — U1 Distributor List')], 'Snapmaker 官方 U1 經銷名單列於港台區；連結為官方名單頁。'),
   CH('Snapmaker 官方商店', 'https://shop.snapmaker.com', 'official-store', [S('https://shop.snapmaker.com/policies/shipping-policy', 'Snapmaker — Shipping policy')], '官方配送政策列出台灣可由中國配送。'),
  ],
  service=F(None, 'unknown', [], '未查到台灣授權維修中心資料；請向經銷商確認。'),
  warranty=F(None, 'unknown', [], '台灣經銷商的保固與物流費用不能由原廠配送頁推定。')),
 dict(id='xyzprinting', name='XYZprinting（三緯）', website='https://www.xyzprinting.com/zh-TW/',
  tw_channels=[],
  service=F(None, 'unknown', [S('https://data.gcis.nat.gov.tw/od/data/api/5F64D864-61CB-4D0D-8AD9-492047CC1EA6?$format=json&$filter=Business_Accounting_NO%20eq%2054352754&$skip=0&$top=1', '經濟部商工行政資料開放平臺 — 公司登記基本資料（統一編號 54352754）', '曜恆國際股份有限公司｜核准設立')],
   '本次未查到能證明 2026 年仍提供服務的台灣官方送修中心或授權維修名單。官方產品手冊所列的台灣公司（三緯國際立體列印科技股份有限公司）統一編號目前在經濟部登記名稱為「曜恆國際股份有限公司」。購買二手機前請把「無法確認官方維修」納入考量。'),
  warranty=F(None, 'unknown', [], '舊保固文件不能證明現行政策。')),
 dict(id='raise3d', name='Raise3D', website='https://www.raise3d.com/',
  tw_channels=[CH('起點設計 KIDEN DESIGN', 'https://shop.kidendesign.com', 'brand-listed-reseller', [S('https://www.raise3d.com/reseller/', 'Raise3D — Resellers')], 'Raise3D 官方經銷商頁列出 Kiden Trading（臺北、臺中）。')],
  service=F('起點設計自行刊載列印機與軟體技術支援頁。', 'claim', [S('https://www.kidendesign.com/support', '起點設計 — 3D 列印機與軟體技術支援')]),
  warranty=F(None, 'unknown', [], '未由 Raise3D 官方經銷頁取得台灣專屬保固期限。')),
 dict(id='ultimaker', name='UltiMaker', website='https://ultimaker.com/',
  tw_channels=[CH('3DMart 三帝瑪', 'https://3dmart.com.tw', 'brand-listed-reseller', [S('https://ultimaker.com/resellers/', 'UltiMaker — Find 3D printer resellers')], 'UltiMaker 官方經銷查詢頁列出 3DMart Taiwan；官方支援頁說明經銷商提供在地購買與保固支援。')],
  service=F('官方說明由經銷商提供在地購買與保固支援。', 'verified', [S('https://support.ultimaker.com/s/article/1667337567855', 'UltiMaker — Where can I find official UltiMaker resellers?')]),
  warranty=F('3DMart 刊載新購 UltiMaker 列印機提供一年保固，並列人為損壞與耗材等限制。', 'claim', [S('https://3dmart.com.tw/blogs/news/3dmart-repair-process', '3DMart 商品維修流程')], '台灣店家條款，不等同全球所有通路的原廠保固。')),
]
for p in printers:
    p['last_verified'] = D
class Dumper(yaml.SafeDumper):
    def ignore_aliases(self, data): return True
with open(sys.argv[1], 'w', encoding='utf-8', newline='\n') as f:
    f.write('# FDM printer brands: Taiwan sales channels, service and warranty. Evidence rules: AGENTS.md.\n')
    yaml.dump(printers, f, Dumper=Dumper, allow_unicode=True, sort_keys=False, width=200)
print(len(printers), 'printer brands written')
