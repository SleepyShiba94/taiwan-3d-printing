"""One-off generator: research B & C → vendors, makerspaces, courses, events, communities YAML.
Kept for traceability; edit the YAML files directly from now on.
Evidence levels follow the research reports. Entries the research could not verify are omitted.
Omitted for privacy: Shopee shops whose handle looks like a personal name.
"""
import yaml, sys, os

D = '2026-12-02'
def S(url, title, quote=None):
    s = {'url': url, 'title': title, 'accessed': D}
    if quote: s['quote'] = quote
    return s
def F(value, evidence, sources=(), note=None):
    f = {'value': value, 'evidence': evidence, 'sources': list(sources)}
    if note: f['note'] = note
    return f

def V(id, name, url, kinds, sources, notes, city=None, physical=False, address=None, repair=None, evidence='claim'):
    v = {'id': id, 'name': name, 'url': url, 'kinds': kinds}
    if city: v['city'] = city
    v['physical_store'] = physical
    if address: v['address'] = address
    if repair: v['repair_claim'] = repair
    v.update({'notes': notes, 'evidence': evidence, 'sources': sources, 'last_verified': D})
    return v

vendors = [
 V('3dmart', '3DMart 三帝瑪', 'https://3dmart.com.tw', ['printers', 'parts', 'filament', 'repair'],
   [S('https://3dmart.com.tw/collections/3d-printers-fdm-fff?page=5', 'FDM/FFF 3D 列印機與相關商品－3DMart'), S('https://3dmart.com.tw/blogs/news/3dmart-repair-process-2026', '3DMart 三帝瑪保固商品維修流程')],
   '販售 Bambu Lab、Prusa、UltiMaker 等列印機與品牌維修零件、熱端、PEI 列印板。Prusa、UltiMaker、Snapmaker 官方經銷名單均列出 3DMart。', city='新北市',
   repair='公告保固商品維修流程，受理其販售品牌的保固與延長保固維修。'),
 V('3dpbase', '3D 列印基地站（通星科技）', 'https://www.3dpbase.com', ['printers', 'filament', 'parts', 'repair'],
   [S('https://www.3dpbase.com/shop/', '3D 列印機、線材與配件選購－3D 列印基地站'), S('https://www.3dpbase.com/channel/', '通星科技 — 通路與維修據點')],
   '販售 ELEGOO 等設備、線材與配件；ELEGOO 官方名單列為台灣獨家經銷商。官網列出台北、新竹、台中、高雄門市。', physical=True,
   repair='公開高雄門市提供 ELEGOO 維修服務。'),
 V('mastech3d', '達億 3D 列印', 'https://www.mastech3d.com', ['printers', 'parts', 'dryer', 'repair'],
   [S('https://www.mastech3d.com/fdm-3d-printers', '線材型 3D 列印機與配件－達億 3D 列印'), S('https://www.mastech3d.com/bambu-lab', '達億 3D 列印 — Bambu Lab')],
   '販售 Bambu Lab 維修件、熱端、噴頭、PEI 板及 SUNLU 烘料設備。官網列出新北、台中、高雄服務據點。',
   repair='自稱 Bambu Lab 授權銷售並提供台灣維修與售後。'),
 V('pinrui', '穿透力 3D 列印 PINRUI', 'https://pinrui.com.tw', ['parts'],
   [S('https://pinrui.com.tw/product/%E6%8B%93%E7%AB%B9-x1-p1-%E6%A9%9F%E5%8F%B0%E5%B0%88%E7%94%A8-%E7%86%B1%E7%AB%AF%E7%9F%BD%E8%86%A0%E5%A5%97-%E8%A4%87%E8%A3%BD/', '拓竹 X1／P1 熱端矽膠套－PINRUI')],
   '販售拓竹 X1／P1 熱端矽膠套等列印配件。'),
 V('3d-zongpu', '台中 3D 總舖（致動有限公司）', 'https://www.ruten.com.tw/store/theta_james/', ['parts', 'extrusion', 'hardware', 'electronics'],
   [S('https://www.ruten.com.tw/store/theta_james/', '3D 總舖露天賣場')],
   'DIY 列印機零件：噴頭、熱端、熱床、軸承、皮帶、鋁擠型、螺絲與步進馬達。賣場刊載台中市南區實體門市。', city='臺中市', physical=True),
 V('3d-onion-shop', '飛行海工坊 3D ONION', 'https://www.3d-onion.com/buy/main_index.php', ['parts'],
   [S('https://www.3d-onion.com/buy/main_index.php', '3D ONION 商品總覽'), S('https://www.3d-onion.com/mymap/main.php', '3D ONION 公司地圖')],
   'Creality／Bambu 零件、熱端、噴頭與 PEI 列印板。官網公司地圖刊載台中市西屯區。（與線材品牌 ONION3D 為不同網站）', city='臺中市'),
 V('colormatrix', '彩家科技 ColorMatrix', 'https://www.colormatrix3d.tw', ['parts', 'filament'],
   [S('https://www.colormatrix3d.tw/pages/%E9%8A%B7%E5%94%AE%E6%93%9A%E9%BB%9E', '彩家科技銷售據點'), S('https://www.ruten.com.tw/store/colormatrix/', 'ColorMatrix 露天商品頁')],
   '噴頭、加熱棒、感溫元件、皮帶與 PTFE 管等維修件，也有自有 PLA 線材。官網列出台中西屯與豐原銷售據點。', city='臺中市'),
 V('yuncreate', '蘊創設計 YUN CREATE', 'https://yuncreate.com.tw/products/', ['parts', 'filament'],
   [S('https://yuncreate.com.tw/products/', '蘊創設計全部商品目錄'), S('https://yuncreate.com.tw/taichung-3d-print/', '蘊創設計台中 3D 列印據點')],
   'Bambu 熱端、PEI／熱床貼片與替換零件，也販售多個品牌線材。官網刊載台中市西區據點。', city='臺中市'),
 V('inn3dstudio', 'Inn 3D Studio', 'https://inn3dstudio.com', ['dryer', 'printers'],
   [S('https://inn3dstudio.com/collections/%E5%91%A8%E9%82%8A%E6%A9%9F%E5%99%A8', 'Other Printing Equipments－Inn 3D Studio')],
   'SUNLU S4、eSUN eBox 等線材烘乾箱與周邊設備。官網刊載新竹縣竹北市。', city='新竹縣'),
 V('kiden', '起點設計 KIDEN DESIGN', 'https://www.kidendesign.com', ['printers', 'dryer', 'repair'],
   [S('https://shop.kidendesign.com/products/polymaker-polydryer', 'Polymaker PolyDryer 烘乾防潮兩用機－起點設計'), S('https://www.kidendesign.com/bambu-lab-service', '起點設計 — Bambu Lab 維修服務'), S('https://www.kidendesign.com/1080724-1-3dprinting-service', '起點設計 — 3D 列印機維修服務')],
   'Raise3D 官方經銷名單列出（臺北、臺中）；販售品牌列印設備與烘乾箱。', city='臺北市', physical=True,
   address='臺北市大同區民生西路 292 號 9 樓之 3；臺中市南屯區大墩五街 293 號',
   repair='自稱提供 Bambu Lab 及其他 FDM、光固化機種維修；是否屬特定品牌授權應另向品牌確認。'),
 V('shengyao', '生曜 3D 列印賣場', 'https://shopee.tw/and78788', ['parts'],
   [S('https://shopee.tw/and78788', '生曜 3D 列印賣場－蝦皮')],
   'E3D／MK8 噴頭、熱端、PEI 彈簧鋼板與 PTFE 管。'),
 V('3dprt-maker', '3DPRT-MAKER 創客專賣店', 'https://shopee.tw/3dprt', ['parts', 'extrusion', 'hardware'],
   [S('https://shopee.tw/3dprt', '3DPRT-MAKER 創客專賣店－蝦皮'), S('https://page.line.me/pvz7708m', '3DPRT-MAKER LINE 官方頁')],
   '光軸、直線運動件、熱床、鋁擠型、螺絲與 DIY 零件。店家頁刊載新北市中和區。', city='新北市'),
 V('feasun', '羽耀科技 FEASUN', 'https://www.feasun3d.com', ['printers', 'parts'],
   [S('https://www.ruten.com.tw/store/feasun3d/', '羽耀科技 FEASUN－露天'), S('https://www.feasun3d.com/authorized-distributor/', '羽耀科技 — 原廠代理／認證經銷商')],
   'Creality 等列印設備與配件；店家自稱 Creality 原廠代理（未由品牌名單確認）。露天店家頁刊載台中市西區實體店面。', city='臺中市', physical=True),
 V('cpu-com', '廣華電子', 'https://shop.cpu.com.tw', ['electronics'],
   [S('https://shop.cpu.com.tw/cPath/947', '步進／伺服馬達－廣華電子')], '步進／伺服馬達、馬達固定件與電子控制零件。'),
 V('jin-hua', '今華電子', 'https://jin-hua.com.tw', ['electronics'],
   [S('https://jin-hua.com.tw/page/product/p02.aspx?kw=%E9%A6%AC%E9%81%94&lang=TW', '馬達與驅動搜尋－今華電子')],
   'A4988、DRV8825、TB6600 等馬達驅動與電子模組。官網標示有網路商城與實體門市。', physical=True),
 V('robotkingdom', '機器人王國', 'https://robotkingdom.com.tw', ['electronics', 'parts'],
   [S('https://robotkingdom.com.tw/product-category/actuator/?page=2', '馬達－機器人王國商城'), S('https://robotkingdom.com.tw/member/', '機器人王國公司資料')],
   '步進馬達、驅動器、機構與機器人零件。官網公司資料刊載台北市中正區寧波東街。', city='臺北市'),
 V('piepie', '台灣樹莓派', 'https://piepie.com.tw', ['electronics'],
   [S('https://piepie.com.tw/purchase/', '產品列表－台灣樹莓派')], '小型步進馬達、ULN2003 驅動板、塑膠螺絲包與 maker 電子零件。'),
 V('100y', '勝特力材料 100Y', 'https://www.100y.com.tw', ['electronics', 'parts'],
   [S('https://www.100y.com.tw/product/139433', 'LM8UU 直線軸承－勝特力')], 'LM8UU 等直線軸承及電子、機構材料。官網列有光復與龍山門市。', physical=True),
 V('ibc', 'IBC 軸承網路商店', 'https://www.ibc.com.tw', ['parts'],
   [S('https://www.ibc.com.tw/index.aspx?i=one&id=528996&no=LM-8UU&u=ibc', 'LM-8UU 直線軸承－IBC')], 'LM8UU 與其他直線軸承、線性運動件。'),
 V('3dprow', '3DPW 祥貿科技', 'https://www.3dprow.com', ['parts'],
   [S('https://www.3dprow.com/collections/%E7%9B%B4%E7%B7%9A%E8%BB%B8%E6%89%BF', '直線軸承－3DPW 祥貿科技')], '直線軸承與線性運動零件。'),
 V('misumi-tw', '台灣三住 MISUMI', 'https://tw.misumi-ec.com', ['extrusion', 'parts', 'hardware'],
   [S('https://tw.misumi-ec.com/pr/economy_catalog2023/', 'FA 經濟型型錄台灣版－MISUMI')], '鋁擠型、線性滑軌、皮帶輪、磁鐵及標準機械零件，線上採購。'),
 V('igus-tw', 'igus 易格斯台灣', 'https://www.igus.com.tw', ['parts'],
   [S('https://www.igus.com.tw/drylin-e/linear-modules-with-toothed-belt', '皮帶傳動軸線上商店－igus Taiwan')], '皮帶驅動線性模組、滑動件與 NEMA 步進馬達。'),
 V('orientalmotor-tw', '台灣東方馬達', 'https://www.orientalmotor.com.tw', ['electronics'],
   [S('https://www.orientalmotor.com.tw/tw-zh/products/detail?hinmei=PK566NBW', 'PK566NBW 步進馬達－台灣東方馬達')], '工業級步進馬達與配套驅動器。'),
 V('ea-hwa', '銓譽實業', 'https://www.ea-hwa.com.tw', ['extrusion'],
   [S('https://www.ea-hwa.com.tw/upload_files/2016edm/cht/ea-hwa-aluminum-extrusion-catalogue-cht.pdf', '銓譽實業鋁擠型型錄')], 'AF2020、AF2040 等鋁擠型與連接配件。'),
 V('msmt', '磁之超市（磁通磁性科技）', 'https://www.msmt.com.tw', ['hardware'],
   [S('https://www.msmt.com.tw/products/%E8%B6%85%E5%BC%B7%E5%8A%9B%E7%A3%81%E9%90%B5/', '超強力磁鐵－磁之超市')], '釹鐵硼強力磁鐵與各式磁性零件。官網刊載台北市內湖區。', city='臺北市'),
 V('manashop', '強力磁鐵專賣 ManaShop', 'https://www.manashop.com.tw', ['hardware'],
   [S('https://www.manashop.com.tw/shop/', '釹鐵硼磁鐵訂購－ManaShop')], '釹鐵硼磁鐵及多種尺寸磁鐵，線上商店。'),
 V('bmr3dp', '密斯特 3D 列印 BMR3DP', 'https://linktr.ee/bmr.3dprint', ['repair'],
   [S('https://linktr.ee/bmr.3dprint', 'BMR3DP 官方連結與門市資訊')], '業者公開 FDM／光固化列印機維修聯絡入口，品牌範圍與費用需個案詢價。', city='臺北市',
   address='臺北市萬華區柳州街 47 號', repair='公開 FDM 與光固化列印機維修服務。'),
 V('zaofeng', '造峯 3D 列印', 'https://www.zaofeng.com.tw', ['repair', 'printers'],
   [S('https://www.zaofeng.com.tw/3d-printer-dealer', '造峯 3D 列印 — 3D 印表機經銷／維修'), S('https://www.zaofeng.com.tw/phrozen-repair-center', '造峯 3D 列印 — 維修中心')],
   '高雄據點，經銷 3D 印表機並提供檢測維修。', city='高雄市', address='高雄市三民區鼎山街 576 號 3 樓',
   repair='自稱可承接 3D 印表機檢測維修，含非本店購買的機器。'),
]

WDA_2024 = S('https://ws.wda.gov.tw/Download.ashx?n=MTEyIOW5tOWLnuWLleWKm%2BeZvOWxlee9suWJteWuouWfuuWcsDjmnIjmtLvli5Xos4foqIoucGRm&u=LzAwMS9VcGxvYWQvMjk5L3JlbGZpbGUvNzc2OS8xNjA3MDYvYTY3ZmRmZmUtNWYwMy00ZTU0LWIzZTctODJkYjBmYTM1OWM0LnBkZg%3D%3D', '勞動力發展署 — 112年創客基地8月活動資訊（PDF）')
def M(id, name, city, address, access, use_text, use_ev, use_src, url, fees=None, use_note=None):
    m = {'id': id, 'name': name, 'city': city, 'address': address, 'access': access,
         'public_use': F(use_text, use_ev, use_src, use_note)}
    if fees: m['fees'] = fees
    m.update({'url': url, 'last_verified': D})
    return m
FEE_NA = lambda note='官方頁面未公告費用。': F(None, 'unknown', [], note)

makerspaces = [
 M('ncl-openlab', '國家圖書館多媒體創意實驗中心 OPEN LAB', '臺北市', '臺北市中正區秀山街 4 號 14 樓', 'bookable',
   'IT Maker 區有 3 台 FDM 列印機，其中 1 台可供民眾預約；自備模型檔並向櫃臺預約時段，另有 3D 列印初階活動。', 'verified',
   [S('https://www.ncl.edu.tw/en/openlab-spaces/0Q139502251952891123', '國家圖書館 — IT Maker Area'), S('https://www.ncl.edu.tw/galleries/0Q082552416680935993', '國家圖書館 — OPEN LAB 開幕')],
   'https://www.ncl.edu.tw/en/openlab-spaces/0Q139502251952891123', FEE_NA()),
 M('fablab-taipei', 'Fablab Taipei', '臺北市', '臺北市中山區玉門街 1 號', 'contact',
   '官方定位為開放公眾的 Fab Lab，列有 FDM 3D 列印設備；當期開放時段與會員、材料費未明列，去訪前請先聯絡。', 'verified',
   [S('https://www.fablabtaipei.org/', 'Fablab Taipei 官方網站'), S('https://www.fablabs.io/labs/fablabtaipei', 'FabLabs.io — Fablab Taipei')], 'https://www.fablabtaipei.org/', FEE_NA()),
 M('wda-north-maker', '北分署物聯網創客基地', '新北市', '新北市五股區五工五路 47 號 7 樓', 'certification',
   '依申請書辦理空間與機台使用，設備含 Prusa MK4 等 FDM 機；須先申請，不是隨到隨印。', 'verified',
   [S('https://ws.wda.gov.tw/Download.ashx?n=6ZmE5Lu2MV%2FlibXlrqLln7rlnLDnqbrplpPkvb%2FnlKjnlLPoq4vmm7gucGRm&u=LzAwMS9VcGxvYWQvMC9yZWxmaWxlLzkxMjcvNDE1LzZiY2VlYjFhLThhZDktNDM3NS05ZGU5LWM2YTIxM2I3Nzk5ZC5wZGY%3D%3D', '勞動力發展署北分署 — 創客基地空間使用申請書（PDF）')],
   'https://ws.wda.gov.tw/Download.ashx?n=6ZmE5Lu2MV%2FlibXlrqLln7rlnLDnqbrplpPkvb%2FnlKjnlLPoq4vmm7gucGRm&u=LzAwMS9VcGxvYWQvMC9yZWxmaWxlLzkxMjcvNDE1LzZiY2VlYjFhLThhZDktNDM3NS05ZGU5LWM2YTIxM2I3Nzk5ZC5wZGY%3D%3D',
   F('場地使用免費；耗材由使用者自備或依基地規定。', 'verified', [S('https://ws.wda.gov.tw/Download.ashx?n=6ZmE5Lu2MV%2FlibXlrqLln7rlnLDnqbrplpPkvb%2FnlKjnlLPoq4vmm7gucGRm&u=LzAwMS9VcGxvYWQvMC9yZWxmaWxlLzkxMjcvNDE1LzZiY2VlYjFhLThhZDktNDM3NS05ZGU5LWM2YTIxM2I3Nzk5ZC5wZGY%3D%3D', '勞動力發展署北分署 — 創客基地空間使用申請書（PDF）')])),
 M('ntpc-wugu-innovation', '新北市五股社會創新基地（創客空間）', '新北市', '新北市五股區五權路 13 號 5 樓', 'certification',
   '有 3D 列印等設備；一般民眾需依基地規則完成教育訓練或認證後申請使用。', 'verified',
   [S('https://www.youth.ntpc.gov.tw/youth/ch/app/data/view?id=145&module=youth0001&serno=b541c3c5-7dc1-4798-84da-22dafbd5d5c9', '新北市政府青年局 — 五股社會創新基地'), S('https://startup.sme.gov.tw/home/modules/PDF/PDF_rMap.php?sId=633', '經濟部中小及新創企業署 — 場域資料')],
   'https://www.youth.ntpc.gov.tw/youth/ch/app/data/view?id=145&module=youth0001&serno=b541c3c5-7dc1-4798-84da-22dafbd5d5c9', FEE_NA('機台費用未在官方頁面明列。')),
 M('fablab-taoyuan', 'Fablab Taoyuan（桃園青創指揮部）', '桃園市', '桃園市中壢區環北路 390 號 3 樓', 'certification',
   '一般民眾可申請，但須取得基地機台認證；有 3D 列印機，機台租借請電洽。', 'verified',
   [S('https://youth.tycg.gov.tw/News_Content.aspx?n=11611&s=1470451&sms=14794', '桃園市政府青年事務局 — 青創指揮部設施與設備申請')],
   'https://youth.tycg.gov.tw/News_Content.aspx?n=11611&s=1470451&sms=14794', FEE_NA('機台費未公開；場地收費另依管理要點。')),
 M('typl-makerspace', '桃園市立圖書館新總館 MakerSpace', '桃園市', '桃園市桃園區南平路 303 號（4 樓青少年區）', 'workshops',
   '有 3D 列印、雷射雕刻與機器人設備，以分組 DIY 與教學活動邀請民眾體驗；未查到一般讀者自行預約列印的規則。', 'verified',
   [S('https://www.typl.gov.tw/zh-tw/About/Introduce/50', '桃園市立圖書館 — 總館介紹')], 'https://www.typl.gov.tw/zh-tw/About/Introduce/50'),
 M('yiqi-maker', '衣啟飛翔創客基地', '新竹市', '新竹市北區武陵路 10 號', 'certification',
   '有 3D 列印與雷射設備，曾對一般民眾辦機台認證課。', 'verified',
   [S('https://thmr.wda.gov.tw/cp.aspx?n=2F3AA6D426CAAB64', '勞動力發展署桃竹苗分署 — 衣啟飛翔創客基地')], 'https://thmr.wda.gov.tw/cp.aspx?n=2F3AA6D426CAAB64',
   F('基地頁稱場地與機台免費使用，耗材等細節依申請規則。', 'verified', [S('https://thmr.wda.gov.tw/cp.aspx?n=2F3AA6D426CAAB64', '勞動力發展署桃竹苗分署 — 衣啟飛翔創客基地')])),
 M('tcn-taichung', 'TCN 創客基地（臺中）', '臺中市', '臺中市北區錦平街 40 號 2 樓', 'certification',
   '場域資料列有 3D 列印設備、創客活動與申請使用；實際操作須依會員或認證規定。', 'verified',
   [S('https://startup.sme.gov.tw/home/modules/PDF/PDF_rMap.php?sId=447', '經濟部中小及新創企業署 — TCN 創客基地場域資料')], 'https://startup.sme.gov.tw/home/modules/PDF/PDF_rMap.php?sId=447', FEE_NA()),
 M('tcn-nantou', 'TCN 創客基地（南投）', '南投縣', '南投縣南投市三和一路 8 號', 'workshops',
   '有 3D 列印相關公開活動，部分工作坊對 15 歲以上一般民眾開放；自行操作的資格與費用須向基地確認。', 'verified',
   [S('https://ystc.wda.gov.tw/Content/Uploads/ArticleArea/15b8283b-8aa1-4162-83b2-34d2efe1b9cc.pdf', '勞動力發展署 — 創客基地活動資訊（PDF）')], 'https://ystc.wda.gov.tw/Content/Uploads/ArticleArea/15b8283b-8aa1-4162-83b2-34d2efe1b9cc.pdf'),
 M('south-maker', '南方創客基地', '臺南市', '臺南市新營區大同路 32 號', 'workshops',
   '曾持續對一般民眾辦 3D 列印進階應用活動；未查到自由操作機台的公開費率。', 'verified', [WDA_2024], WDA_2024['url']),
 M('fablab-tainan', 'FabLab Tainan', '臺南市', '臺南市南區西門路一段 358 號 1 樓', 'contact',
   '臺南市政府創意資源頁列為自造與交流空間；未查到現行使用 3D 印表機的資格或價格，請先向場地方確認。', 'verified',
   [S('https://creativetainan.culture.tainan.gov.tw/index.php?lang=cht&pages=2&task=plus&temp=resources', '臺南市政府文化局 — 臺南創意中心創意資源')],
   'https://creativetainan.culture.tainan.gov.tw/index.php?lang=cht&pages=2&task=plus&temp=resources'),
 M('tnpl-makerspace', '臺南市立圖書館新總館創客空間', '臺南市', '臺南市永康區康橋大道 255 號', 'bookable',
   '持借閱證、12 歲以上可依規定申請使用，設備含 3D 列印機。', 'verified',
   [S('https://www.tnpl.tn.edu.tw/n15144085635891631350/n1Content', '臺南市立圖書館 — 創客空間使用須知')], 'https://www.tnpl.tn.edu.tw/n15144085635891631350/n1Content',
   F('每台設備每小時 NT$100，不足 1 小時以 1 小時計；持臺南市國、高中職、大專院校學生證可享 1 小時免費（限本人）。', 'verified',
     [S('https://www.tnpl.tn.edu.tw/n15144085635891631350/n1Content', '臺南市立圖書館 — 創客空間使用須知', '每台設備每小時收費100元，不足1小時仍以1小時計')])),
 M('maker-inn', '創客小棧 Maker Inn', '高雄市', '高雄市前鎮區凱旋四路 105 號活動中心 3 樓', 'workshops',
   '曾對一般民眾辦 FDM 3D 列印機研習，以工作坊與創業輔導為主；未查到自由租機的費率。', 'verified', [WDA_2024], WDA_2024['url']),
 M('pinway', 'Pinway 駁二 8 號倉庫', '高雄市', '高雄市鹽埕區瀨南街 8 號', 'workshops',
   '提供含 3D 列印的 Maker 課程體驗；不代表可自行租用印表機。', 'verified',
   [S('https://takao.kcg.gov.tw/article/802', '高雄市政府 — 青創空間 Pinway 打造創意實踐場域'), S('https://findit.sme.gov.tw/tw/Res/2390', '經濟部 FINDIT — Pinway 駁二 8 號倉庫')], 'https://findit.sme.gov.tw/tw/Res/2390'),
 M('nstm-maker', '國立科學工藝博物館創客工場', '高雄市', '高雄市三民區九如一路 720 號', 'workshops',
   '館方資料可確認曾設創客工場並辦 3D 列印課程；未查到一般民眾自行使用設備的現行辦法。', 'verified',
   [S('https://www.nstm.gov.tw/FileHandler.ashx?fid=b8b15248-8e34-464b-96f1-e08d212e5b86&oid=2EDE5107-8FE8-45D2-964E-1D37D6ECD09B', '國立科學工藝博物館 — 館務年報（創客工場）')], 'https://www.nstm.gov.tw/'),
 M('nkust-maker', '國立高雄科技大學創夢工場', '高雄市', '高雄市燕巢區大學路 1 號', 'contact',
   '設備頁列 Prusa CORE One 共 10 台與預約計價資訊；未明文確認校外民眾皆可取得帳號，請先詢問。', 'verified',
   [S('https://maker.nkust.edu.tw/devices/20', '國立高雄科技大學創夢工場 — FDM 3D Printer Prusa CORE One')], 'https://maker.nkust.edu.tw/devices/20'),
 M('alien-tribe-hualien', '外星人部落（花蓮青年發展中心新創基地）', '花蓮縣', '花蓮縣花蓮市海岸路 17 號', 'bookable',
   '團隊頁公開自助式 3D 列印機與雷射機租借服務。', 'claim',
   [S('https://ydc.org.tw/zh-hant/teams/team_intro/135/', '花蓮青年發展中心 — 外星人部落團隊介紹'), S('https://ydc.org.tw/zh-hant/intro/', '花蓮青年發展中心 — 新創基地介紹')], 'https://ydc.org.tw/zh-hant/teams/team_intro/135/',
   FEE_NA('價格未在頁面明列，使用前請洽詢。')),
 M('hualien-smart-edu', '花蓮縣智慧教育中心', '花蓮縣', '花蓮縣花蓮市達固湖灣大路 1 號', 'restricted',
   '有 3D 列印等智慧製造設備，主要服務學校與教育活動；未查到一般個人租機規則。', 'verified',
   [S('https://smart.hlc.edu.tw/', '花蓮縣智慧教育中心 官方網站')], 'https://smart.hlc.edu.tw/'),
 M('tticc', 'TTICC 臺東縣原住民文化創意產業聚落', '臺東縣', '臺東縣臺東市鐵花路 82 號', 'bookable',
   '設備資料列 MakerBot Z18 等設備，並有平日設備租借申請與保證金規範；資格及金額以申請附件為準。', 'verified',
   [S('https://tticc.taitung.gov.tw/', 'TTICC 官方網站'), S('https://tticc.taitung.gov.tw/zh-tw/about/tticc', 'TTICC — 關於 TTICC')], 'https://tticc.taitung.gov.tw/'),
 M('penghu-maker', '澎湖創客基地', '澎湖縣', '澎湖縣馬公市民族路 63 號 綜合實習大樓 5 樓', 'contact',
   '以提供民眾創客設備與課程為宗旨，包含 3D 列印；個人操作資格與費用依基地當期公告。', 'verified',
   [S('https://gomaker.hi-net.com.tw/about.php', '澎湖創客基地 — 基地介紹')], 'https://gomaker.hi-net.com.tw/about.php'),
 M('nchu-maker', '國立中興大學數位自造工坊', '臺中市', '臺中市南區興大路 145 號（圖書館 5 樓）', 'restricted',
   '有 3D 列印，機台使用免費、材料另計；以校內師生為主，非一般公共機房。', 'verified',
   [S('https://www.lib.nchu.edu.tw/service.php?Key=47&cID=20', '國立中興大學圖書館 — 數位自造工坊')], 'https://www.lib.nchu.edu.tw/service.php?Key=47&cID=20'),
]

CAT115 = S('https://job.taiwanjobs.gov.tw/upload/115/16b83898-2598-445e-9ea6-612fbc465f3e.pdf', '勞動力發展署 — 115年度產業人才投資計畫政策性產業課程明細目錄（PDF）')
CAT115_S = S('https://ws.wda.gov.tw/Download.ashx?n=MTE15bm05bqm55Si5qWt5Lq65omN5oqV6LOH6KiI55Wr5pS%2F562W5oCn55Si5qWt6Kqy56iL5qC45a6a5piO57Sw6KGoLeWNl%2BWIhue9si5wZGY%3D%3D&u=LzAwMS9VcGxvYWQvMzExL3JlbGZpbGUvOTMzOC8xOTAxNTYvMTNjZjk1NDAtZTEyNS00YjBiLTkyMWQtOGE4MTc5N2M1YWJhLnBkZg%3D%3D', '勞動力發展署雲嘉南分署 — 115年度產業人才投資計畫政策性產業課程明細目錄（PDF）')
def C(id, name, provider, kind, url, sources, status, city=None, start=None, end=None, hours=None, fee=None, notes=None):
    c = {'id': id, 'name': name, 'provider': provider, 'kind': kind}
    if city: c['city'] = city
    if start: c['start'] = start
    if end: c['end'] = end
    if hours: c['hours'] = hours
    if fee is not None: c['fee_twd'] = fee
    c['status'] = status
    if notes: c['notes'] = notes
    c.update({'url': url, 'sources': sources, 'last_verified': D})
    return c
SELF_RUN = '分署自辦職前訓練：符合錄訓資格者，材料費、學雜費及訓練期間勞保費由政府負擔。'

courses = [
 C('wda-yct-3dprint-prototype', '3D列印與客製化模型打樣01（加開班）', '勞動力發展署雲嘉南分署永康就業中心', 'government',
   'https://yct168.wda.gov.tw/News_Content.aspx?n=3457B06B7217EC61&s=00F179CF3B30BEB9&sms=9F8CD839BDD2F62F',
   [S('https://yct168.wda.gov.tw/News_Content.aspx?n=3457B06B7217EC61&s=00F179CF3B30BEB9&sms=9F8CD839BDD2F62F', '勞動力發展署雲嘉南分署 — 招生報名：3D列印與客製化模型打樣'), S('https://yct168.wda.gov.tw/cp.aspx?n=246C24A9734A9FCD', '勞動力發展署雲嘉南分署 — 自辦職前訓練')],
   'registering', '臺南市', '2027-02-22', '2027-08-12', notes=f'報名期間 2026-11-14～2027-02-11。{SELF_RUN}'),
 C('wda-tcnr-jewelry-3dprint-2', '珠寶3D列印班第2期', '勞動力發展署中彰投分署', 'government',
   'https://tcnr.wda.gov.tw/', [S('https://ws.wda.gov.tw/Download.ashx?n=MTE15bm06Ieq6L6m6IG35YmN6KiT57e05oub6KiT57Ch5LuLMTIxNi5wZGY%3D&u=LzAwMS9VcGxvYWQvMzEwL3JlbGZpbGUvOTMwMi8xODYwNjQvOGViNDZjM2UtY2Y1NC00ZDBlLWJiNzUtM2FkZjk3N2Y5ODgyLnBkZg%3D%3D', '勞動力發展署中彰投分署 — 115年自辦職前訓練招生簡介（PDF）')],
   'in-progress', '臺中市', '2026-11-30', '2027-04-02', 604, notes=SELF_RUN),
 C('nkust-fdm-equipment-01', 'FDM 3D列印智慧製造設備班第01期', '國立高雄科技大學', 'government', CAT115['url'], [CAT115],
   'upcoming', '高雄市', '2027-03-06', '2027-04-24', 42, 11000, '產業人才投資方案：一般身分補助 80%（估計實付 NT$2,200），特定身分補助 100%；先繳費、結訓審核後撥付補助。'),
 C('wda-tcnr-product-3d', '產品造型設計與3D製作整合實務班第1期', '勞動力發展署中彰投分署', 'government',
   'https://tcnr.wda.gov.tw/cp.aspx?n=5C6BE71F26FE16BF&s=7F53A33FFB371EB1', [S('https://tcnr.wda.gov.tw/cp.aspx?n=5C6BE71F26FE16BF&s=7F53A33FFB371EB1', '勞動力發展署中彰投分署 — 職業訓練課程')],
   'ended', '臺中市', '2026-08-03', '2026-12-01', 644, notes='課綱含 3D 列印原理、機型與材料、專題與輸出。' + SELF_RUN),
 C('tipa-3dprint-engineer-01', '3D列印工程人員與3D建模繪圖實務班第01期', '社團法人台灣產業人才培育協會', 'government', CAT115['url'], [CAT115],
   'ended', '臺南市', '2026-05-09', '2026-07-11', 54, 9600, '產業人才投資方案；作為費用參考。'),
 C('chiayi-ai-3d-a01', 'AI協同產品開發與3D建模列印實務A班第01期', '社團法人嘉義市多元產業推廣協會', 'government', CAT115['url'], [CAT115],
   'ended', '嘉義市', '2026-07-22', '2026-09-21', 54, 9800, '產業人才投資方案；作為費用參考。'),
 C('changhua-3dprint-proto-01', '3D列印打樣應用實務班第01期', '彰化縣職訓教育協會', 'government', CAT115['url'], [CAT115],
   'ended', '彰化縣', '2026-06-11', '2026-07-30', 45, 10000, '產業人才投資方案；作為費用參考。'),
 C('pidc-genai-3dprint-01', '生成式AI與影像判讀輔助之3D列印機器實作班第01期', '財團法人塑膠工業技術發展中心', 'government', CAT115_S['url'], [CAT115_S],
   'ended', '臺南市', '2026-08-15', '2026-09-19', 36, 11870, '產業人才投資方案；作為費用參考。'),
 C('pidc-webcam-3dscan-01', 'Webcam×GAI影像式3D掃描與模型重建實務班第01期', '財團法人塑膠工業技術發展中心', 'government', CAT115_S['url'], [CAT115_S],
   'ended', '臺南市', '2026-08-16', '2026-09-20', 36, 12000, '內容偏 3D 掃描與模型重建；產業人才投資方案。'),
 C('cycu-solidworks-3dprint-03', 'SolidWorks AI輔助繪圖與3D列印建模班第03期', '中原大學推廣教育處', 'university',
   'https://oce.cycu.edu.tw/course/detail/1155L0017/', [S('https://oce.cycu.edu.tw/course/detail/1155L0017/', '中原大學推廣教育處 — SolidWorks AI輔助繪圖與3D列印建模班第03期')],
   'in-progress', '桃園市', '2026-11-21', '2027-01-23', 42, 8200, '頁面列一般補助 NT$6,560。'),
 C('ntut-ai-3dprint-2day', 'AI建模與3D列印實務（二日密集班）', '國立臺北科技大學進修部推廣教育中心', 'university',
   'https://sce.ntut.edu.tw/p/406-1034-157021%2Cr2441.php', [S('https://sce.ntut.edu.tw/p/406-1034-157021%2Cr2441.php', '國立臺北科技大學 — AI建模與3D列印實務（二日密集班）')],
   'unknown', '臺北市', fee=6800, notes='頁面早鳥價 NT$6,800；以 ChatGPT、Hi3D、SolidWorks、Bambu Studio 示範。實際梯次請看頁面更新。'),
 C('ntut-3dprint-intro-2', '3D列印與建模－入門課程（第二期）', '國立臺北科技大學進修部推廣教育中心', 'university',
   'https://aps-staff.ntut.edu.tw/sce/Main?func=Course&g=g5&op=ShowDetail&open_code=20260174', [S('https://aps-staff.ntut.edu.tw/sce/Main?func=Course&g=g5&op=ShowDetail&open_code=20260174', '國立臺北科技大學 — 3D列印與建模－入門課程（第二期）')],
   'cancelled', '臺北市', '2026-09-19', '2026-10-04', 28, 12000, '頁面顯示招生不足停開；可作為課綱與價格參考。'),
 C('tcfst-03s077', '「3D列印你的夢想」3D列印設計實務與運用', '財團法人自強工業科學基金會', 'private',
   'https://edu.tcfst.org.tw/web/tw/class/show.asp?courseidori=03S077', [S('https://edu.tcfst.org.tw/web/tw/class/show.asp?courseidori=03S077', '自強工業科學基金會 — [03S077] 3D列印設計實務與運用')],
   'unknown', notes='夜間班；地點、梯次與費用以當期頁面為準。'),
 C('tcfst-03s079', '3D列印與機器人整合應用', '財團法人自強工業科學基金會', 'private',
   'https://edu.tcfst.org.tw/web/tw/class/show.asp?courseidori=03S079', [S('https://edu.tcfst.org.tw/web/tw/class/show.asp?courseidori=03S079', '自強工業科學基金會 — [03S079] 3D列印與機器人整合應用')],
   'unknown', notes='適合已有基礎、想做機構整合者；梯次與費用以當期頁面為準。'),
 C('ntpc-chongguang-3dprint', '基礎手機攝影、APP、AI、與3D列印生活化', '新店崇光社區大學', 'community-college',
   'https://cci.ntpc.edu.tw/cht/index.php?class_id=19987&code=list&ids=25', [S('https://cci.ntpc.edu.tw/cht/index.php?class_id=19987&code=list&ids=25', '新北市社區大學聯合資訊網 — 課程資料')],
   'ended', '新北市', '2026-03-11', '2026-05-13', fee=1600, notes='2026 春季，週三晚上；學分費 NT$1,600。生活應用入門。'),
 C('wda-mooc-3dprint-culture', '當3D列印遇上文化創意', '勞動力發展署職業訓練數位學習網', 'online',
   'https://openstudy.wda.gov.tw/mooc/course_link.php?groupId=10', [S('https://openstudy.wda.gov.tw/mooc/course_link.php?groupId=10', '勞動力發展署職業訓練數位學習網 — 3D列印系列')],
   'available', 'online', hours=2, notes='線上 120 分鐘，概念與應用案例入門；頁面未列費用。'),
 C('ntpc-ezlearn-3dprint-basic', '零基礎3D列印入門', '新北市政府數位學習平臺', 'online',
   'https://ezlearn.ntpc.gov.tw/courses/detail/22230', [S('https://ezlearn.ntpc.gov.tw/courses/detail/22230', '新北市政府數位學習平臺 — 零基礎3D列印入門')],
   'available', 'online', notes='線上自學；頁面未列費用。'),
]

def E(id, name, organizer, start, end, month, venue, city, relevance, url, sources, notes=None):
    e = {'id': id, 'name': name, 'organizer': organizer}
    if start: e['start'] = start
    if end: e['end'] = end
    if month: e['typical_month'] = month
    e.update({'venue': venue, 'city': city, 'relevance': relevance})
    if notes: e['notes'] = notes
    e.update({'url': url, 'sources': sources, 'last_verified': D})
    return e
VENUE_TBA = '依主辦單位公告'
events = [
 E('tw-3dprinting-am-2027', '台灣3D列印暨積層製造設備展', '展昭國際企業', '2027-08-04', '2027-08-07', 8, '台北南港展覽館 2 館 4 樓', '臺北市', 'core',
   'https://3dprinting.chanchao.com.tw/', [S('https://3dprinting.chanchao.com.tw/ExhibitorInfo', '展昭國際 — 2027 台灣3D列印暨積層製造設備展參展資訊')], '台灣最直接聚焦 3D 列印與積層製造的商展，通常與台北國際自動化工業大展同期。'),
 E('taipei-automation-2027', '台北國際自動化工業大展', '台灣智慧自動化與機器人協會、展昭國際等', '2027-08-04', '2027-08-07', 8, VENUE_TBA, '臺北市', 'related',
   'https://tairos.chanchao.com.tw/', [S('https://tairos.chanchao.com.tw/ExhibitorInfo', '展昭國際 — 2027 展覽資訊')], '自動化、機器人與智慧製造；3D 列印不是所有展區主題。'),
 E('timtos-2027', 'TIMTOS 台北國際工具機展', '外貿協會、臺灣機械工業同業公會', '2027-03-02', '2027-03-06', 3, VENUE_TBA, '臺北市', 'related',
   'https://www.timtos.com.tw/', [S('https://www.timtos.com.tw/zh-tw/menu/1683F5660BF4FAFED0636733C6861689/info.html', 'TIMTOS — 常見問題'), S('https://cloudcdn.taiwantradeshows.com.tw/2027/timtos/kit-en/application-kit-en.pdf', 'TIMTOS 2027 Fact Sheet / Application Kit（PDF）')],
   '雙年展；展品分類含積層製造。'),
 E('ampa-2027', 'Taipei AMPA 台北國際汽機車零配件展', '外貿協會與產業公協會', '2027-04-13', '2027-04-16', 4, VENUE_TBA, '臺北市', 'related',
   'https://www.taipeiampa.com.tw/', [S('https://www.taipeiampa.com.tw/zh-tw/news/FF2D422C50EFBBF4FAFED0636733C6861689/list-info.html', 'Taipei AMPA — 2027 展覽資訊')], '可看汽車零件與原型應用，不是 3D 列印專展。'),
 E('monitech-2027', '智慧製造展 Monitech', '台灣顯示器產業聯合總會、展昭國際', '2027-04-21', '2027-04-23', 4, VENUE_TBA, '臺北市', 'related',
   'https://www.monitech.com.tw/', [S('https://www.monitech.com.tw/', '智慧製造展 官方網站')], '智慧工廠與設備整合；積層製造相關性視當屆參展商而定。'),
 E('computex-2027', 'COMPUTEX TAIPEI', '外貿協會、台北市電腦公會', '2027-06-01', '2027-06-04', 6, VENUE_TBA, '臺北市', 'related',
   'https://www.computextaipei.com.tw/', [S('https://www.computextaipei.com.tw/zh-tw/media/516E2AE597DC7FB1/info.html?cr=2', 'COMPUTEX 2027 dates')], '運算、AI 與硬體生態；3D 列印僅為可能出現的周邊應用。'),
 E('maker-faire-taipei', 'Maker Faire Taipei', 'Maker Faire Taipei 團隊', None, None, None, VENUE_TBA, '臺北市', 'core',
   'https://makerfairetaipei.com/', [S('https://makerfairetaipei.com/', 'Maker Faire Taipei 官方網站')], '涵蓋自造、機器人、數位製造與 3D 列印，歷屆常在秋季舉辦；2027 年日期尚未公告。'),
]

def CM(id, name, platform, url, focus, evidence, sources):
    return {'id': id, 'name': name, 'platform': platform, 'url': url, 'focus': focus, 'evidence': evidence, 'sources': sources, 'last_verified': D}
communities = [
 CM('ptt-printer3d', 'PTT Printer3D 看板', 'PTT', 'https://www.ptt.cc/bbs/Printer3D/index.html', '搜尋台灣使用者過往的機器選購、切片、材料與故障討論；舊文較多，請注意發文日期。', 'community',
    [S('https://www.ptt.cc/bbs/Printer3D/index1.html', 'PTT — Printer3D 看板')]),
 CM('mobile01-3dprint', 'Mobile01 3D 列印相關討論', 'Mobile01', 'https://www.mobile01.com/topicdetail.php?f=368&t=6586527', '以關鍵字找單一機型的開箱與疑難討論；屬使用者經驗，不應當成規格或產地事實。', 'community',
    [S('https://www.mobile01.com/topicdetail.php?f=368&t=6586527', 'Mobile01 — 3D 列印相關討論範例')]),
 CM('fablab-taipei-group', 'Fablab Taipei Facebook 社團', 'Facebook', 'https://www.facebook.com/groups/fablabtaipei/', '臺北自造活動、工具與作品交流；開放時段請回官方網站確認。', 'community',
    [S('https://www.fablabs.io/labs/fablabtaipei', 'FabLabs.io — Fablab Taipei profile')]),
 CM('fablab-tainan-group', 'FabLab Tainan Facebook 社團', 'Facebook', 'https://www.facebook.com/groups/fablabtainan/', '臺南自造社群與活動訊息；場址與機台現況請另向場地方確認。', 'community',
    [S('https://www.fablabs.io/labs/fablabtainan', 'FabLabs.io — FabLab Tainan profile')]),
 CM('healing-print-johnny', '療癒打印所 Johnny', 'YouTube', 'https://www.youtube.com/channel/UCVlY9v6f4rrLFr_cQWdF8LA', '中文 FDM 實作、模型與列印影片；個別建議請對照機器官方手冊。', 'community',
    [S('https://www.youtube.com/channel/UCVlY9v6f4rrLFr_cQWdF8LA', 'YouTube — 療癒打印所 Johnny')]),
 CM('nexline-line', '次元線「3D列印創客討論社群」', 'LINE 社群', 'https://linktr.ee/nexline', '作品與基礎問題交流；由業者經營。', 'claim',
    [S('https://linktr.ee/nexline', '次元線 — 社群與頻道連結')]),
 CM('3dpbase-youtube', '3D 列印基地站', 'YouTube', 'https://www.youtube.com/watch?v=PtMrNJkavqI', '中文機器、切片與操作影片；由經銷商經營，規格請回品牌官方核對。', 'claim',
    [S('https://www.youtube.com/watch?v=PtMrNJkavqI', 'YouTube — 3D列印基地站影片')]),
 CM('bmr3dp', '密斯特 3D 列印 BMR3DP', '影音與社群入口', 'https://linktr.ee/bmr.3dprint', '台灣 FDM／光固化列印、維修與作品內容；由業者經營。', 'claim',
    [S('https://linktr.ee/bmr.3dprint', 'BMR3DP — 官方連結聚合頁')]),
 CM('teama-youtube', '台灣天馬 TEAMA 3D Solution Expert', 'YouTube', 'https://www.youtube.com/channel/UC5lhzvxHkmDeci-tHloc-fQ', '工業 3D 掃描、列印設備與案例；廠商行銷內容。', 'claim',
    [S('https://www.youtube.com/channel/UC5lhzvxHkmDeci-tHloc-fQ', 'YouTube — 台灣天馬 TEAMA')]),
 CM('git-youtube', 'GIT 通業技研', 'YouTube', 'https://www.youtube.com/channel/UC-N5TAEHGy40UZJGavhQxcA', '工業級 3D 掃描、逆向工程與積層製造案例；廠商公開素材。', 'claim',
    [S('https://www.youtube.com/channel/UC-N5TAEHGy40UZJGavhQxcA', 'YouTube — GIT通業技研')]),
]

class Dumper(yaml.SafeDumper):
    def ignore_aliases(self, data): return True
out = sys.argv[1]
for name, data, header in [
    ('vendors.yaml', vendors, 'Shops for printers, parts, components and repairs. notes/addresses are what the shop publishes (evidence: claim).'),
    ('makerspaces.yaml', makerspaces, 'Public makerspaces with 3D printers. access: bookable | certification | workshops | restricted | contact.'),
    ('courses.yaml', courses, 'Curated courses (government courses from the live API are in generated/courses.json). status as of last_verified.'),
    ('events.yaml', events, 'Events and exhibitions. relevance: core (3D printing focused) | related.'),
    ('communities.yaml', communities, 'Communities and channels. evidence: community (user-run) | claim (vendor-run).'),
]:
    with open(os.path.join(out, name), 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'# {header}\n')
        yaml.dump(data, f, Dumper=Dumper, allow_unicode=True, sort_keys=False, width=200)
    print(name, len(data))
