# Builds research/v2/R2b_channels.yaml (suppliers opened and read by the Tech Lead on 2026-12-22). Quotes are checked by scripts/verify-quotes.mjs.
import yaml
A='2026-12-22'
def v(id,name,url,kinds,good,terms,store,notes,src,**k):
    d=dict(id=id,name=name,url=url,kinds=kinds)
    for f in ('region','city','address'):
        if f in k: d[f]=k[f]
    d.update(good_for=good,search_terms=terms)
    if 'min' in k: d['min_order_note']=k['min']
    d.update(physical_store=store,notes=notes,evidence='claim',sources=[dict(url=u,title=t,accessed=A,quote=q) for u,t,q in src],last_verified=A)
    return d
L=[
v('kindori','金正利螺絲','https://www.kindori.com.tw/',['fasteners','tools'],'內六角螺絲、螺帽、華司、間隔柱與套環，可在網站直接下單。',['內六角孔螺絲','螺帽','間隔柱'],True,'螺絲專業店，網站有購物車，也可填詢問單。小額訂單的運費與處理費較高，建議一次買齊。',
  [('https://www.kindori.com.tw/','金正利螺絲有限公司','內六角孔螺絲'),('https://www.kindori.com.tw/contact','聯絡我們－金正利螺絲','地址：新竹市中華路四段625號')],city='新竹市',address='新竹市中華路四段625號',min='滿 3,000 元免運；滿 500 元加收處理費 100 元，500 元以下加收 200 元，運費另計'),
v('dachscrew','大成螺絲','https://www.dachscrew.com.tw/',['fasteners'],'不鏽鋼、銅、鋁與合金鋼螺絲，還有鋼珠、圓球。適合帶樣品去比對尺寸。',['機械螺絲','自攻螺絲','鋼珠'],True,'自述 1982 年成立，批發與零售都有。網站沒有購物車，以電話或到店詢問為主。',
  [('https://www.dachscrew.com.tw/about-us.html','關於我們－大成螺絲','不銹鋼、鐵、銅、鋁、合金鋼、中碳鋼等各項材質'),('https://www.dachscrew.com.tw/contact-us.html','聯絡我們－大成螺絲','重慶北路四段71號1樓')],city='臺北市',address='台北市士林區重慶北路四段71號1樓'),
v('cifong','啟鋒螺絲五金','https://www.cifong.com.tw/',['fasteners'],'螺絲、螺帽、扣環、插銷與心軸，也接受特殊規格訂製。',['螺帽','扣環','心軸'],True,'自述是螺絲工廠開設的螺絲專賣店，以電話或詢問單聯絡。',
  [('https://www.cifong.com.tw/about-us.html','公司簡介－啟鋒螺絲五金','專售各種材質的螺絲、螺帽、鉚釘'),('https://www.cifong.com.tw/contact-us.html','聯絡方式－啟鋒螺絲五金','大雅區建興路 136 號')],city='臺中市',address='台中市大雅區建興路 136 號'),
v('icshop','iCShop 電子材料商城','https://www.icshop.com.tw/',['electronics','fasteners'],'開發板、感測器，加上 M2–M5 小包裝螺絲螺帽，電子零件和螺絲可以一次買齊。',['內六角','螺母','ESP32'],False,'以電子零件為主的網路商城，螺絲另有專屬分類。',
  [('https://www.icshop.com.tw/categories/screws-nuts','螺絲螺帽－iCShop','十字圓頭、扁頭、自攻牙、內六角、塑膠螺絲與各式螺母'),('https://www.icshop.com.tw/','iCShop 電子材料商城','上架 4,000 多種開發板、感測器模組與電子材料')]),
v('taiwaniot','台灣物聯科技 TaiwanIOT','https://www.taiwaniot.com.tw/',['electronics'],'Arduino、ESP32、Raspberry Pi 與感測器，適合把列印外殼做成智慧小物。',['ESP32','感測器','擴充板'],False,'自述台南現貨，並提供學校與機關報價核銷。',
  [('https://www.taiwaniot.com.tw/shop/','產品型錄－台灣物聯科技','台南現貨')]),
v('ald','振宇五金','https://www.ald.com.tw/',['hardware','tools','adhesives','finishing'],'住家附近就能買的螺絲、砂紙、膠類與手工具，急用時最方便。',['砂紙','AB膠','螺絲','游標卡尺'],True,'全台連鎖五金賣場，也有線上購物與工具租賃。各店品項不同，特殊小螺絲請先詢問。',
  [('https://www.ald.com.tw/','振宇五金官網','點亮全台101家門市'),('https://www.ald.com.tw/about-zhenyu/','關於振宇－振宇五金','全台第一家開放式五金賣場')]),
v('trplus','特力屋','https://www.trplus.com.tw/',['hardware','tools','storage'],'DIY 修繕用品、收納箱與工具，門市可以直接看尺寸。',['密封箱','砂紙','噴漆'],True,'居家修繕連鎖通路，有線上購物。',
  [('https://www.trplus.com.tw/','特力屋官網','提供DIY修繕、居家裝修及生活機能提升的各項解決方案')]),
v('rs-tw','RS 台灣（RS Components）','https://twcn.rs-online.com/web/',['electronics','motion','tools','fasteners'],'規格書齊全的電子與機械零件，適合需要確定規格的風扇、電源與感測器。',['熱敏電阻','軸流風扇','螺紋嵌件'],False,'工業零件通路，許多小零件以整包販售，下單前先看包裝數量。',
  [('https://twcn.rs-online.com/web/','工業解決方案和電器組件－RS','RS 是工業和電子解決方案領域的領先供應商')]),
v('sciket','科研市集 SCiKET','https://www.sciket.com/',['tools','finishing','fasteners','storage'],'卡尺、砂紙、膠帶、溫度計與實驗室容器，學校與公司可開報價單。',['數位卡尺','砂紙','乾燥劑'],False,'以研發採購為主的網站，整合多家供應商。',
  [('https://www.sciket.com/','科研市集 SCiKET','提供用品耗材、儀器設備、工具五金、化學品試劑')]),
v('jikuan','集冠科技','http://www.jikuan.com.tw/',['extrusion','motion'],'2020、3030 等鋁擠型與連接座、端蓋、螺帽，可代客裁切，適合做機架或封箱。',['JA2020','連接座','端蓋'],False,'鋁擠型加工與配件批發零售，裁切與運費請先詢價。',
  [('http://www.jikuan.com.tw/products/info.php?id=16370','商品展示－集冠科技','鋁擠架構及鋁擠型配件批發零售')],city='新北市',address='新北市鶯歌區二甲里甲五街55號'),
v('maker-inc','創客（鋁擠型材料配件）','https://maker-inc.com/',['extrusion'],'鋁擠型材料、配件與客製工作檯。',['鋁擠型','配件'],False,'主要承接機械設備，也標示鋁擠型配件零售，請先詢價。',
  [('https://maker-inc.com/tw/product/%E9%8B%81%E6%93%A0%E5%9E%8B%E6%9D%90%E6%96%99%E9%85%8D%E4%BB%B6.html','鋁擠型材料配件－創客','各式鋁擠型材料配件零售')],city='臺南市',address='718台南市關廟區長裕街196號'),
v('artshop-kuotai','國泰美術社 Artshop','https://www.artshop.com.tw/',['crafts','finishing','adhesives','materials'],'壓克力顏料、畫筆、模型材料、切割與黏貼工具，適合成品上色。',['模型材料','壓克力顏料','切割墊'],True,'師大附近的美術用品店，也有網路訂購。',
  [('https://www.artshop.com.tw/','Artshop 國泰美術社','實體門市在台北市師範大學旁'),('https://www.artshop.com.tw/index.php?route=information/contact','連絡我們－國泰美術社','和平東路一段184-2號1樓')],city='臺北市',address='台北市大安區和平東路一段184-2號1樓',min='滿 3,000 元免運'),
v('mrjoe','MR.JOE HOBBY 模型專門店','https://store.mrjoe.com.tw/',['finishing','crafts','adhesives'],'補土、底漆噴罐、UV 補土與保護漆，用來填層紋和打底。',['補土','底漆','保護漆'],False,'模型專門網路商店，補土與噴罐各有分類。',
  [('https://store.mrjoe.com.tw/en/category/6477','補土－MR.JOE HOBBY','超速秒硬UV補土'),('https://store.mrjoe.com.tw/en/category/6472','噴罐 補土/保護漆－MR.JOE HOBBY','噴罐 補土/保護漆')]),
v('leisuretoy','熱血模型','https://www.leisuretoy.com.tw/',['finishing','crafts','adhesives'],'補土、光固化補土與模型膠，適合修補接縫。',['光固化補土','模型膠'],False,'模型網路商店，補土有獨立分類。',
  [('https://www.leisuretoy.com.tw/collections/%E8%A3%9C%E5%9C%9F-%E5%85%89%E5%9B%BA%E5%8C%96%E8%A3%9C%E5%9C%9F','補土 / 光固化補土－熱血模型','補土 / 光固化補土')]),
v('bearmama','小熊媽媽 DIY','https://www.bearmama.com.tw/',['crafts','adhesives','tools'],'鑰匙圈五金、飾品配件、UV 膠與接著劑，把列印品做成吊飾或飾品。',['鑰匙圈','五金配件','UV膠'],True,'手作材料專門店，有實體門市與線上購物。',
  [('https://www.bearmama.com.tw/','小熊媽媽 DIY 購物網','擁有200坪實體門市與線上購物平台'),('https://www.bearmama.com.tw/','小熊媽媽 DIY 購物網','店內有萬種DIY手作材料、飾品配件')],city='臺北市',address='台北市大同區重慶北路一段30號地下1樓'),
v('daiso-tw','DAISO 大創百貨','https://www.daiso.com.tw/',['storage','crafts','hardware'],'密封盒、小收納盒、磁鐵與手工藝小物，適合少量試做。',['密封盒','收納盒','手工藝'],True,'低價生活雜貨連鎖，各店品項不同。密封效果請自己用濕度計確認。',
  [('https://www.daiso.com.tw/info/news','最新消息－DAISO 大創百貨','提供各式收納、廚房、居家清潔、文具、化妝、手工藝')]),
v('ikea-tw','IKEA 宜家家居','https://www.ikea.com.tw/zh',['storage'],'收納盒、層架與桌子，可當線材櫃或列印機工作桌。',['收納盒','層架','密封罐'],True,'有門市與線上購物。',
  [('https://www.ikea.com.tw/zh','IKEA 線上購物','並提供本島運送及超商取貨的服務')]),
v('pchome-dry','PChome 24h（防潮乾燥劑）','https://24h.pchome.com.tw/store/DGBK1R',['storage','dryer'],'乾燥劑與防潮箱耗材，急用時到貨快。',['乾燥劑','防潮箱','濕度計'],False,'綜合購物網站的防潮分類。請選可重複烘乾、會變色的乾燥劑，較好判斷何時該換。',
  [('https://24h.pchome.com.tw/store/DGBK1R','防潮乾燥劑－PChome 24h 購物','防潮乾燥劑 | 耗材式防潮箱')]),
v('ruten','露天市集','https://www.ruten.com.tw/',['fasteners','electronics','crafts','parts'],'個人與小店家的零散小零件，常能只買幾顆。',['熱熔螺母','M3 銅柱','時鐘機芯'],False,'拍賣平台，賣家品質不一。下單前看評價、尺寸與退貨條件。',
  [('https://www.ruten.com.tw/','露天市集','全台最大的網路購物市集')]),
v('flashlaser','飛瑞翔雷射加工','https://flashlaser.tw/',['services'],'壓克力、木板、泡棉與不鏽鋼的雷射切割雕刻，補上列印做不好的大平板。',['壓克力切割','雷射雕刻'],True,'標示單件與少量也可用 Email 附圖詢價。目前不切割鋁與黃銅。',
  [('https://flashlaser.tw/','雷射切割・雷射雕刻代工－飛瑞翔','單件、打樣或少量都可以附圖詢價')],city='新北市'),
v('inhere3d','印核工廠 In Here.','https://inhere3d.com/',['services'],'自己的機器印不了的材料：金屬、尼龍、透明件，也有 CNC 與雷射切割。',['金屬3D列印','CNC','線上估價'],True,'上傳 STL 或 STEP 就能線上估價。',
  [('https://inhere3d.com/','印核工廠 In Here.','24小時線上報價系統'),('https://inhere3d.com/contact','聯絡我們－印核工廠','台中市大雅區神林南路460號')],city='臺中市',address='台中市大雅區神林南路460號'),
v('mizardesign','三隻毛毛蟲設計（IR工坊）','https://www.mizardesign.com/',['services'],'快速打樣與小量生產，沒有列印機也能先做出一件。',['代印','打樣'],False,'可線上傳檔估價，自述 24 小時內回覆。',
  [('https://www.mizardesign.com/','3D 列印代工服務－IR工坊','服務台灣各地並可線上傳檔估價')],city='臺北市'),
v('jlc3dp','JLC3DP','https://jlc3dp.com/',['services'],'光固化、MJF 尼龍與金屬列印，適合家用機做不到的材料。',['MJF','SLA','SLM'],False,'海外代工網站。下單前把運費、進口稅與寄送時間一起算進去。',
  [('https://jlc3dp.com/','Online 3D Printing Service－JLC3DP','professional 3D printing services with SLA, MJF, SLM, FDM, SLS')],region='cross-border'),
v('craftcloud','Craftcloud','https://craftcloud3d.com/',['services'],'一次比較多家代印廠的價格與材料。',['Nylon','Metal','CNC'],False,'海外比價平台，標示沒有最低訂購量。運費與稅金另計。',
  [('https://craftcloud3d.com/','Craftcloud','Instant quotes')],region='cross-border'),
v('lcsc','LCSC 立創商城（國際站）','https://www.lcsc.com/',['electronics'],'連接器、線材與電子零件，一次買很多種時適合。',['JST connector','thermistor','MOSFET'],False,'海外電子零件通路，網站為英文。少量購買時運費可能比零件貴。',
  [('https://www.lcsc.com/','LCSC Electronics','LCSC is a global electronic components distributor')],region='cross-border'),
]
open('research/v2/R2b_channels.yaml','w',encoding='utf8',newline='\n').write(yaml.safe_dump(L,allow_unicode=True,sort_keys=False,width=1000))
print(len(L))
