# A3b：指定線材品牌所有權、資本與實際製造地查核

研究日期：2026-12-02

## 現有資料中應明確修正的項目

1. **Anycubic：** `brands.yaml` 的 `hq_country: HK` 不應因香港締約實體而列為已驗證總部國家；應改為 `unknown`，並將香港限縮描述為歐洲、英國及其他地區的締約實體所在地。（見 Anycubic [1]）
2. **Flashforge：** `parent_company` 不宜再完全留白；北交所披露文件顯示，截至該文件資料時點，金華閃鑄控股有限公司持有浙江閃鑄三維科技有限公司 71.7960%。最終控制人仍未查到可在本文具名的法人資料。（見 Flashforge [2]）
3. **R3D：** `manufacturing.evidence` 可由 `unknown` 改為 `claim`：2025 品牌型錄宣稱工廠位於中國安徽蕪湖繁昌經濟開發區；但營運法律主體仍應維持 `unknown`。（見 R3D [1][2]）
4. **ELEGOO：** `parent_company` 仍不應填成母公司，但應補記 36Kr 報導的 2025 年大疆創新策略投資；報導未給持股比例，不能據此推定控制權。（見 ELEGOO [2]）
5. **eSUN：** `manufacturing.evidence` 應由 `unknown` 改為 `verified`；現行 CQM 證書附件列出孝感市易生新材料有限公司的湖北孝感認證地址及 3D 列印材料「研發、生產」範圍。`parent_company` 亦應補入截至 2024-06-30 的控制資訊，但自然人不得具名。（見 eSUN [2][3]）
6. **Spectrum Filaments：** `parent_company` 應補記 Blue Gravity Capital SCA RAIF 持有 70.9% 的登記鏡像資料及 2026-09-09 起始日期；其上層最終控制者仍為 `unknown`。（見 Spectrum Filaments [2]）
7. **colorFabb：** `manufacturing.evidence` 應由 `unknown` 改為 `claim`，結論限於廠商宣稱從粒料到成品均由荷蘭團隊完成，不得提升為獨立驗證。（見 colorFabb [2]）
8. **ERYONE：** `manufacturing.evidence` 應由 `unknown` 改為 `claim`；官方頁宣稱自有工廠及廣東供應鏈，但沒有可獨立驗證的線材廠址與 SKU 對應。（見 ERYONE [2]）
9. **GEEETECH：** `manufacturing.evidence` 可改為 `claim`，但製造國／工廠位置仍為 `unknown`；OEM 頁只自稱生產列印耗材，未給工廠地址。（見 GEEETECH [2]）
10. **Raise3D：** `manufacturing` 應維持 `unknown`；PVA+ SDS 的「Manufacturer address」只能記為法規文件中的製造商地址，不能直接當成實際工廠證明。（見 Raise3D [2]）

## 1. Anycubic（anycubic）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方條款按地區列出 ANYCUBIC INNOVATION US INC.、日本實體及香港 ANYCUBIC TECHNOLOGY HK LIMITED；中國版服務協議另列深圳市縱維雲上科技有限公司及關聯公司。這些是締約／服務主體，不等於集團總部或母公司。[1][2] |
| 最終母公司／股東／投資人 | `verified` / `unknown` | 36Kr 報導 2026 年 B 輪由國泰海通、達晨聯合領投，並有 Challenger Venture Capital、Mirae Asset Capital (China) 與 Qingbo Fund 參投；持股比例、最終母公司與控制權未披露。[3] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 可驗證深圳服務營運與香港締約實體，也有中國投資機構參與融資；但香港締約主體不是香港總部或香港資本控制的證明。[1][2][3] |
| 實際製造地 | `unknown` | 已查閱的官方條款與融資報導未提供線材實際生產工廠；未查到可驗證的廠址或認證附件。[1][2][3] |
| 原料／關鍵零組件來源 | `unknown` | 未查到可驗證的樹脂、添加劑、色母或線軸供應商名稱。[1][2] |

來源：
1. https://www.anycubic.com/en/termsService — Terms and Conditions — Anycubic — accessed: 2026-12-02。原文：「Europe,United Kingdom | ANYCUBIC TECHNOLOGY HK LIMITED」
2. https://www.anycubic.com/zh/termsService — 用户服务协议 — Anycubic — accessed: 2026-12-02。原文：「〖深圳市纵维云上科技有限公司〗及其现在或将来存在的关联公司」
3. https://eu.36kr.com/en/newsflashes/3857128736379910 — Anycubic has completed hundreds of millions of yuan in Series B financing — 36Kr — accessed: 2026-12-02。原文：「This round of financing is jointly led by Cathay Haitong and Dachen」

## 2. Flashforge（flashforge）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方隱私政策將浙江閃鑄三維科技有限公司列為 Flashforge，並列浙江金華註冊地址。[1] |
| 最終母公司／股東／投資人 | `verified` / `unknown` | 北交所披露文件記載金華閃鑄控股有限公司持有 71.7960%；其餘股東為數名自然人，本文不具名。該控股公司的上層最終控制資料未查到。[2] |
| 中國大陸／香港資本關聯 | `verified` | 營運公司與 71.7960% 法人股東均為中國大陸公司；未查到香港法人持股證據。[1][2] |
| 實際製造地 | `unknown` | 文件只證明公司註冊地址與其營業範圍包含工程塑料及合成樹脂製造，未提供足以對應 Flashforge 線材的實際工廠地址。[1][2] |
| 原料／關鍵零組件來源 | `unknown` | 未查到具名的樹脂、添加劑、色母或線軸供應商。[1][2] |

來源：
1. https://auth.flashforge.com/en/privacyPolicy — Privacy Policy — Flashforge — accessed: 2026-12-02。原文：「Zhejiang Flashforge 3D Technology Co., Ltd. (collectively referred to as \"Flashforge\", \"we\", \"us\", or \"our\")」
2. https://www.bse.cn/disclosure/2024/2024-03-22/1711102828_732584.pdf#page=40 — 关于广州晶华精密光学股份有限公司公开发行股票审核问询函中有关财务事项的说明 — 北京證券交易所 — accessed: 2026-12-02。原文：「金华闪铸控股有限公司：71.7960%」

## 3. Raise3D（raise3d）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方銷售條款將 Raise3D 定義為上海復志信息科技股份有限公司（Shanghai Fusion Tech Co., Ltd.）共同所有權下的公司群；PVA+ SDS 的供應商為美國 Raise 3D Technologies, Inc.。[1][2] |
| 最終母公司／股東／投資人 | `unknown` | 「共同所有權」只證明關係公司群，條款未揭露最終母公司、股東比例或實益控制人。[1] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 上海公司是關係公司群的共同所有權參照主體，證明中國大陸公司關聯；未查到香港資本或香港母公司證據。[1] |
| 實際製造地 | `unknown` | PVA+ SDS 列出中國江蘇南通的「Manufacturer address」，但依本研究規則，法規製造商地址不能單獨證明該址為實際擠線工廠。[2] |
| 原料／關鍵零組件來源 | `claim` | Raise3D 宣稱 MetalFuse 與 BASF Forward AM 合作並使用其 Ultrafuse 金屬線材；這是該系統的具名材料夥伴，不是 Raise3D 自有品牌一般塑膠線材的上游樹脂來源。[3] |

來源：
1. https://www.raise3d.com/legal/sales-terms-and-order-specifications-agreement/ — Sales Terms and Order Specifications Agreement — Raise3D — accessed: 2026-12-02。原文：「under common ownership with Shanghai Fusion Tech Co., Ltd.」
2. https://s1.raise3d.com/2026/04/Raise3D_Premium_PVA_SDS_EU_EN_V2.0.pdf — Raise3D Premium PVA+ Safety Data Sheet — Raise3D — accessed: 2026-12-02。原文：「Manufacturer address: Building A1, Huanghai Road, Tongzhou District, Nantong City, Jiangsu Province, China 226300」
3. https://www.raise3d.com/news/raise3d-launches-metalfuse-a-3d-printing-full-in-house-solution-using-ultrafuse-metal-filaments-from-basf-forward-am-which-allows-small-batch-production-of-metal-parts-with-full-design-freed/ — Raise3D Launches MetalFuse — Raise3D — accessed: 2026-12-02。原文：「developed in close collaboration with BASF Forward AM as material partner」

## 4. R3D（r3d）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `unknown` | 品牌型錄與 HIPS TDS 使用 Wuhu R3D Technology Co., Ltd.，但目前商店條款／隱私政策沒有列出完整營運法律主體；未查到可核對的公司登記文件。[1][2] |
| 最終母公司／股東／投資人 | `unknown` | 未查到公司登記、股東名冊、投資公告或母公司披露。[1][2] |
| 中國大陸／香港資本關聯 | `claim` / `unknown` | 文件把品牌聯絡與製造名稱連到中國安徽蕪湖，但未取得股權資料；可說有中國營運／製造宣稱，不能推定中國資本控制，也未查到香港資本證據。[1][2] |
| 實際製造地 | `claim` | 2025 品牌型錄宣稱工廠在安徽蕪湖繁昌經濟開發區；HIPS TDS 亦列同地區，但沒有獨立認證或工廠證書，因此維持廠商 `claim`。[1][2] |
| 原料／關鍵零組件來源 | `unknown` | 未查到具名的樹脂、添加劑、色母或線軸供應商。[1][2] |

來源：
1. https://pub-mediabox-storage.rxweb-prd.com/exhibitor/document/exh-6836f275-9af1-44bf-8cec-28ff6d8dcdaa/f93e4c9f-5f71-42c4-800c-952b839ea527.pdf — 2025 R3D Product Catalog — R3D（Formnext 展商文件） — accessed: 2026-12-02。原文：「Factory-Fanchang Economic Development Zone, Wuhu City, Anhui Province, China」
2. https://3d.nice-cdn.com/upload/file/HIPS_SPEC_DATA_SHEET.pdf — R3D HIPS FILAMENT Technical Data Sheet — Wuhu R3D Technology Co., Ltd. — accessed: 2026-12-02。原文：「Wuhu R3D Technology Co., Ltd. Add: Fanchang Economic Development Zone, Wuhu, Anhui,China」

## 5. Protopasta（protopasta）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方聯絡頁列 Protoplant, INC，地址為美國華盛頓州溫哥華。[1] |
| 最終母公司／股東／投資人 | `unknown` | 已查閱的官方聯絡頁與 FAQ 未披露母公司、股東或投資人。[1][2] |
| 中國大陸／香港資本關聯 | `unknown` | 未查到中國大陸或香港法人持股、投資或控制資料；不能將未查到寫成「沒有」。[1][2] |
| 實際製造地 | `claim` | 廠商 FAQ 宣稱所有 Protopasta 產品均由 Protoplant 在美國華盛頓州溫哥華生產；未取得獨立工廠認證，因此維持 `claim`。[2] |
| 原料／關鍵零組件來源 | `claim` | Carbon Fiber PLA 頁具名 NatureWorks 4043D PLA Resin，並稱添加 15 wt% 短切碳纖；這只適用於該產品，不能外推至全系列。[3] |

來源：
1. https://proto-pasta.com/pages/contact-us — Contact Us — Protoplant, makers of Protopasta — accessed: 2026-12-02。原文：「Protoplant, INC」
2. https://proto-pasta.com/pages/general-faq — General FAQ — Protoplant, makers of Protopasta — accessed: 2026-12-02。原文：「All Protopasta products are produced at Protoplant, in Vancouver, Washington, USA.」
3. https://proto-pasta.com/pages/carbon-fiber-pla — Carbon Fiber PLA — Protoplant, makers of Protopasta — accessed: 2026-12-02。原文：「Protopasta Carbon Fiber PLA is made from NatureWorks 4043D PLA Resin」

## 6. Spectrum Filaments（spectrum）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方隱私政策列 Spectrum Group Sp. z o.o.，波蘭 Pęcice，KRS 0000560153。[1] |
| 最終母公司／股東／投資人 | `verified` / `unknown` | KRS 資料鏡像顯示 Blue Gravity Capital SCA RAIF 自 2026-09-09 起持有 90 股、約 70.9%；其餘 29.1% 由一名自然人持有。Blue Gravity 的最終控制者未查到。[2] |
| 中國大陸／香港資本關聯 | `unknown` | 已查到的法律主體與多數法人股東資料未顯示中國大陸或香港持股；仍不能據此斷言完全沒有間接資本關聯。[1][2] |
| 實際製造地 | `claim` | 官方首頁宣稱所有線材均為內部製造並標示「European made」，但沒有獨立證書附錄給出擠線廠址，因此只列廠商 `claim`，不能僅由公司地址推定工廠。[3] |
| 原料／關鍵零組件來源 | `unknown` | 未查到具名的樹脂、添加劑、色母或線軸供應商。[3] |

來源：
1. https://spectrumfilaments.com/en/privacy-policy/ — Privacy policy — Spectrum Filaments — accessed: 2026-12-02。原文：「Spectrum Group Sp. z o.o. with its registered office in Pęcice, Poland」
2. https://www.bizraport.pl/krs/0000560153/spectrum-group-spolka-z-ograniczona-odpowiedzialnoscia — SPECTRUM GROUP sp. z o.o., Pęcice — BizRaport（KRS 資料鏡像） — accessed: 2026-12-02。原文：「Blue Gravity Capital Sca Raif posiada 90 udziałów, które stanowią 70,9% firmy.」
3. https://spectrumfilaments.com/en/ — Homepage — Spectrum Filaments — accessed: 2026-12-02。原文：「All filaments from our portfolio are in-house made.」

## 7. KINGROON（kingroon）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `unknown` | 加拿大已放棄的 KINGROON 商標申請目前列 SHENZHEN QIPANG TECHNOLOGY CO., LTD. 為權利人；官方 About 卻列 SHENZHEN KINGROON TECH CO LIMITED 及香港地址。兩者關係與現行商店營運者未獲登記文件釐清。[1][2] |
| 最終母公司／股東／投資人 | `unknown` | 未查到上述實體的股權、母公司或投資公告；已放棄商標申請的權利人欄位不能證明現行最終所有權。[1][2] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 商標資料可驗證中國深圳法人關聯，官方頁另給香港地址；但地址與商標關聯都不能證明香港資本或最終控制權。[1][2] |
| 實際製造地 | `claim` | 官方 About 宣稱所有產品在 37,000 平方公尺惠州工業園生產；這是品牌行銷說法，未查到 ISO 證書附件或獨立工廠證明。[2] |
| 原料／關鍵零組件來源 | `unknown` | 官方頁只宣稱內部原料合成，沒有具名樹脂、添加劑、色母或線軸供應商。[2] |

來源：
1. https://ised-isde.canada.ca/cipo/trademark-search/1981234?wbdisable=true — Canadian Trademarks Details: KINGROON — 1981234 — Canadian Intellectual Property Office — accessed: 2026-12-02。原文：「SHENZHEN QIPANG TECHNOLOGY CO., LTD.」
2. https://kingroon.com/en-germany/pages/about-kingroon-3d — About Kingroon 3D — KINGROON — accessed: 2026-12-02。原文：「Unlike outsourced manufacturers, every Kingroon product is born in our 37,000㎡ Huizhou Industrial Park.」

## 8. ELEGOO（elegoo）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 2026 官方條款按地區列深圳市智能派科技有限公司、ERLE LLC 與香港愛樂酷科技有限公司為銷售／服務實體。[1] |
| 最終母公司／股東／投資人 | `verified` / `unknown` | 36Kr 報導 2025 年完成數億元人民幣策略融資，投資方為大疆創新；持股比例、最終母公司與實際控制權未披露。[2] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 可驗證深圳與香港營運實體，以及中國大陸投資人；香港營運實體本身不是香港資本控制的證明。[1][2] |
| 實際製造地 | `unknown` | 條款與融資報導皆未提供線材實際生產工廠；未查到可驗證的線材工廠證書或附錄。[1][2] |
| 原料／關鍵零組件來源 | `unknown` | 未查到具名的線材樹脂、添加劑、色母或線軸供應商。[1][2] |

來源：
1. https://www.elegoo.com/pages/terms — User Agreement — ELEGOO — accessed: 2026-12-02。原文：「If you are located in Mainland China, \"ELEGOO\" refers to \"Shenzhen Elegoo Technology Co., Ltd.\".」
2. https://eu.36kr.com/zh/p/3562896588242051 — 智能派获大疆投资的更多细节：三年内年营收要超50亿｜36氪首发 — 36Kr — accessed: 2026-12-02。原文：「本轮投资方为大疆创新（DJI）。」

## 9. eSUN（esun）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方 About 明述網站由 Shenzhen Esun Industrial Co., Ltd.（深圳光華偉業股份有限公司）營運，並列深圳註冊地址。[1] |
| 最終母公司／股東／投資人 | `verified` | 截至 2024-06-30 的半年度報告列易達生物新技術（深圳）有限合夥企業持股 33.0543%，並說明一名自然人直接及間接合計控制 52.97%；依要求不具名該自然人。[2] |
| 中國大陸／香港資本關聯 | `verified` | 營運公司、主要法人股東、實際控制結構及孝感生產子公司均在中國大陸；本文來源未顯示香港法人控制。[1][2][3] |
| 實際製造地 | `verified` | 2025 CQM ISO 9001 證書附件列孝感市易生新材料有限公司，認證地址為湖北孝感市孝南區經濟開發區新華路，範圍含 PLA、PCL 與 3D 列印材料研發、生產。[3] |
| 原料／關鍵零組件來源 | `unknown` | 證書確認 PLA、PCL 與 3D 列印材料的研發／生產範圍，但未具名外部乳酸、樹脂、添加劑、色母或線軸供應商。[3] |

來源：
1. https://www.esun3d.com/about-us — About eSUN — eSUN — accessed: 2026-12-02。原文：「This website (www.esun3d.com) is operated by Shenzhen Esun Industrial Co., Ltd. (Brand: \"eSUN\").」
2. https://qxb-pdf-osscache.qixin.com/AnBaseinfo/dd114cf562a5b173a1e3700d188c1d7f.pdf — 深圳光华伟业股份有限公司2024年半年度报告 — 深圳光華偉業股份有限公司（全國股轉系統披露文件快取） — accessed: 2026-12-02。原文：「合计控制公司52.97%股份，为公司实际控制人」
3. https://www.esun3d.com/uploads/ISO-three-system-certification-certificate-min1.pdf#page=2 — Quality Management System Certificate 00225Q21133R4M — China Quality Mark Certification Group — accessed: 2026-12-02。原文：「孝感市易生新材料有限公司…聚乳酸（PLA）、聚己内酯（PCL）、3D打印材料的研发、生产」

## 10. GEEETECH（geeetech）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方隱私政策將 HK GETECH CO., LIMITED 列為網站營運者；官方 About 亦以同一香港公司名義介紹業務。[1] |
| 最終母公司／股東／投資人 | `unknown` | 官方頁未披露 HK GETECH CO., LIMITED 與 Shenzhen Getech Technology Co., Ltd. 的持股關係、母公司或最終控制人。[1][2] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 可驗證香港網站營運實體及官方資料中的深圳公司關聯，但未查到股權文件；因此不能判定香港或中國大陸資本控制比例。[1][2] |
| 實際製造地 | `claim` / `unknown` | OEM/ODM 頁自稱研發與生產 3D 列印耗材並有現代化設施，但沒有工廠地址；「有生產」為廠商 `claim`，實際製造地仍為 `unknown`。[2] |
| 原料／關鍵零組件來源 | `unknown` | 官方僅稱使用高純度原料，未具名樹脂、添加劑、色母或線軸供應商。[2] |

來源：
1. https://support.geeetech.com/privacy-policy-ezp-27.html — Privacy Policy — GEEETECH — accessed: 2026-12-02。原文：「This Privacy Statement explains how HK GETECH CO.,LIMITED (“Geeetech” “we,” “us,” or “our”) collects」
2. https://support.geeetech.com/oemodm-services-ezp-33.html — OEM/ODM services — GEEETECH — accessed: 2026-12-02。原文：「We are a high-tech enterprise specializing in the R&D and production of 3D printing consumables」

## 11. ERYONE（eryone）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方 About 將公司列為 Shenzhen Eryone Technology Co., Ltd.，成立於 2018 年；屬公司自己的法律／公司揭露。[1] |
| 最終母公司／股東／投資人 | `unknown` | 已查閱的官方 About 與工廠頁未披露母公司、股東比例或投資人。[1][2] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 可驗證中國深圳營運實體及廣東供應鏈／工廠宣稱；未查到香港法人或股權資料，因此資本控制仍未知。[1][2] |
| 實際製造地 | `claim` | 官方頁宣稱在中國廣東營運自有工廠、5,000 平方公尺車間與 200 多名工人；未提供可獨立核對的地址或認證附件，故只列 `claim`。[2] |
| 原料／關鍵零組件來源 | `unknown` | 未查到具名的樹脂、添加劑、色母或線軸供應商。[1][2] |

來源：
1. https://www.eryone.com/about-us/ — About Us — ERYONE — accessed: 2026-12-02。原文：「Founded in 2018, Shenzhen Eryone Technology Co., Ltd.」
2. https://ca.eryone3d.com/pages/about-eryone — ABOUT ERYONE — ERYONE — accessed: 2026-12-02。原文：「We also operate self-owned factories, featuring a 5,000-square-meter workshop」

## 12. colorFabb（colorfabb）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方交易條款以 colorFabb B.V. 為契約與供貨主體，適用荷蘭法。[1] |
| 最終母公司／股東／投資人 | `unknown` | 官方說明 colorFabb 起初是 Helian Polymers 的專案，但這不是現行持股或母公司證明；未查到可核對的現行股東資料。[3] |
| 中國大陸／香港資本關聯 | `unknown` | 已查閱的法律條款與品牌說明未披露中國大陸或香港持股；不能把未查到解讀為不存在。[1][3] |
| 實際製造地 | `claim` | colorFabb 宣稱開發、生產、品管與從粒料到成品的流程都由荷蘭團隊內部完成；屬廠商行銷陳述，未獨立驗證。[2] |
| 原料／關鍵零組件來源 | `claim` | 官方說明具名 Eastman，稱曾共同推出 Amphora 共聚酯；這只支持特定 Amphora 系列的材料關係，不能外推至全產品線。[2] |

來源：
1. https://colorfabb.com/terms-conditions — Terms & Conditions of colorFabb B.V. — colorFabb — accessed: 2026-12-02。原文：「These terms and conditions apply to all offers and all agreements regarding the orders of colorFabb B.V..」
2. https://support.colorfabb.com/hc/en-150/articles/360002291878-What-sets-colorFabb-materials-apart-from-the-rest — What sets colorFabb materials apart from the rest? — colorFabb Helpcenter — accessed: 2026-12-02。原文：「with Eastman…all of it done by a small and dedicated team here in the Netherlands.」
3. https://support.colorfabb.com/hc/en-150/articles/360002291898--PLA-and-PHA-How-come-you-know-this-for-sure — PLA and PHA. How come you know this for sure? — colorFabb Helpcenter — accessed: 2026-12-02。原文：「colorFabb started as a project of Helian Polymers」

## 13. Prusament（prusament）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方商店條款列捷克 Prusa Research a.s.（IČO 066 49 114）為營運／賣方，註冊於布拉格；條款另說 PRUSAMENT 商標由 Prusa Development a.s. 持有並授權使用。[1] |
| 最終母公司／股東／投資人 | `unknown` | 商標授權關係不是母子公司或股權證明；已查閱來源未揭露 Prusa Research a.s. 的最終股東結構。[1] |
| 中國大陸／香港資本關聯 | `unknown` | 已查閱的法律條款與製造文章未披露中國大陸或香港持股；不能據此斷言完全沒有間接資本關聯。[1][2][3] |
| 實際製造地 | `claim` | 官方宣稱 Prusament 在捷克布拉格總部生產，且美國德拉瓦州據點使用同型機器與當地採購材料生產；均為廠商陳述，未提升為獨立驗證。[2][3] |
| 原料／關鍵零組件來源 | `unknown` | 美國文章只說使用當地採購材料，未具名樹脂、添加劑、色母或線軸供應商；歐洲來源亦未給具名供應商。[3] |

來源：
1. https://www.prusa3d.com/page/general-terms-and-conditions_231236/ — General Terms and Conditions — Prusa Research — accessed: 2026-12-02。原文：「Prusa Research a.s., IČO: 066 49 114…PRUSAMENT® are registered trademarks of Prusa Development a.s.」
2. https://blog.prusa3d.com/what-it-takes-to-manufacture-3d-printers-in-europe_91532/ — What it takes to manufacture 3D printers in Europe — Prusa Research — accessed: 2026-12-02。原文：「We manufacture our printers, filaments and resins directly in our HQ in Prague, Czech Republic」
3. https://blog.prusa3d.com/the-great-recap-of-2024-in-prusa-research_110103/ — The Great Recap of 2024 in Prusa Research — Prusa Research — accessed: 2026-12-02。原文：「used with locally sourced materials, so the filament is truly made in the USA.」
