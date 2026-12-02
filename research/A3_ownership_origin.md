# A3：國際品牌股權、資本來源與實際製造地研究

研究日期：2026-12-02

## 判讀方式

- 本稿只採用可開啟的官方登記、交易所申報／年報、認證文件、公司法律頁面、官方產品／工廠頁面，以及使用者允許的具名媒體報導。
- `verified`：登記／申報／認證，或公司法律與正式公司揭露所直接證實的範圍。
- `claim`：品牌在官方行銷、About、工廠或產品頁的自述。
- `community`：本稿未採用。
- `unknown`：已查來源沒有可靠答案；地址、法規上的 manufacturer、倉庫或客服主體均不自行推論為工廠、總部或最終母公司。
- 同一品牌同時有線材與列印機時合併處理，但會在製造欄分開說明。

## 現有資料中應明確修正的項目

1. **Bambu Lab：** `brands.yaml` 把 BAMBULAB LIMITED 的所在地與總部列為 unknown；香港公司註冊處可驗證其為香港公司，而 Bambu Lab 安全白皮書明載總部在深圳。這仍不代表香港公司是最終母公司，也不證明實際工廠在深圳。[Bambu Lab 來源 1、3]
2. **eSUN：** `brands.yaml` 說 ISO 來源已 404、因此製造地 unknown；目前可開啟的 CQM 證書附件明列湖北孝感公司及「PLA、PCL、3D列印材料」的研發、生產範圍，應改為 verified。[eSUN 來源 2]
3. **SUNLU／JAYO：** `brands.yaml` 把 SUNLU 最終母公司列 unknown，並特別警告不能把 JAYO 推成 SUNLU 子品牌。2026 年深交所申報稿已直接揭露安徽三綠科技股份有限公司擁有 SUNLU 與 JAYO 等品牌、JAYO 是其品牌之一，且江坤合計控制 70.00% 表決權；原資料已過時且就 JAYO 關係而言是錯的。[SUNLU 來源 1；JAYO 來源 1]
4. **Creality：** `brands.yaml` 以香港銷售條款主體支撐公司／總部欄，並將母公司與製造地列 unknown。港交所招股書證實發行人是 2014 年於中國成立的深圳市創想三維科技股份有限公司、列出控制股東，也證實惠州、武漢、深圳生產設施及耗材自製範圍；把香港簽約主體當成集團核心或總部會誤導。[Creality 來源 1]
5. **colorFabb：** `brands.yaml` 將製造地列 unknown；官方製造說明已明確宣稱從塑膠粒到成品都由荷蘭團隊完成，應至少改為 `claim`（不是獨立驗證）。[colorFabb 來源 2]
6. **Overture：** `brands.yaml` 說公司所在地 unspecified；官方聯絡頁與 SDS 均列出 Houston 地址，可補上營運／供應商地址。但沒有州登記檔，因此不得再推論其註冊州或實際工廠。[Overture 來源 2]
7. **Raise3D：** `brands.yaml` 將線材製造地列 unknown；現行官方 PVA SDS 的 manufacturer 欄列出中國江蘇南通地址，可對該產品改為 verified 的「法規文件所列製造商地址」，但不能外推所有線材。[Raise3D 來源 2]
8. **Anycubic：** `brands.yaml` 的 `hq_country: HK` 是由香港簽約主體推得，證據不足。官方條款另列中國服務主體在深圳；應把「香港簽約主體」與「總部」分開，總部仍為 unknown。[Anycubic 來源 1、2]

## 1. Bambu Lab（線材、列印機）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 香港公司註冊處列 BAMBULAB LIMITED（公司編號 3090952）於 2021-10-06 在香港成立。官方使用條款另按地區列 Bambulab USA Inc.、上海輪廓科技有限公司、深圳市拓竹科技有限公司、Bambulab GmbH、Bambu Japan Co., Ltd. 等；這些是區域營運／簽約主體，不能據此判定最終母公司。[1][2] |
| 最終母公司／股東／投資人 | `verified` / `unknown` | 36Kr 報導稱 2023 年一輪融資的投資方包括銘石投資、淡馬錫、True Light、五源資本。該報導同時記錄 Bambu Lab 與騰訊均否認當時所傳的新一輪騰訊投資。沒有可開啟的股權登記或申報文件足以判定最終母公司與現行持股比例。[4] |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 深圳、上海營運主體與香港 BAMBULAB LIMITED 均可證實；安全白皮書稱總部在深圳。這些只能證實營運與公司登記關聯，不能等同最終股權或資本來源；最終資本來源 unknown。[1][2][3] |
| 實際製造地 | `unknown` | 英國 PSTI 聲明把深圳市拓竹科技有限公司列為 H2S 的 manufacturer，但所列深圳地址是製造商地址，不是獨立證明的工廠地址；未找到可驗證的實際組裝廠或線材擠出廠。[5] |
| 原料／關鍵零組件來源 | `unknown` | 已查來源未具名披露線材樹脂供應商，亦未披露列印機關鍵零組件的自製／外購比例。 |

來源：

1. https://www.cr.gov.hk/docs/wrpt/RNC063_2021.10.04-2021.10.10.pdf — “Newly Incorporated / Registered Companies” — Companies Registry, Hong Kong — accessed: 2026-12-02。原文：「BAMBULAB LIMITED … 3090952 … 06-10-2021」。
2. https://cdn1.bambulab.com/warranty/en/Bambu%20Lab%20Laser%20Module%20Terms%20of%20Use.pdf — “Bambu Lab Laser Module Terms of Use” — Bambu Lab — accessed: 2026-12-02。原文：「China: Shanghai Lunkuo Technology Co., Ltd. and Shenzhen Tuozhu Technology Co., Ltd.」。
3. https://cdn1.bambulab.com/trust-center/file/Security-White-Paper%28en%29.pdf — “Security White Paper” — Bambu Lab — accessed: 2026-12-02。原文：「headquartered in Shenzhen, China, with offices in Shanghai and Austin」。
4. https://www.36kr.com/p/3566526394481543 — 「拓竹幾近完成新一輪融資，大廠參投」 — 36Kr／硬氪 — accessed: 2026-12-02。原文：「拓竹上一輪融資完成於2023年，投資方包括銘石投資、淡馬錫、True Light、五源資本」。
5. https://cdn1.bambulab.com/psti/UK%20PSTI%20Statement%20of%20Compliance_H2S.pdf — “UK PSTI Statement of Compliance — H2S” — Bambu Lab — accessed: 2026-12-02。原文：「Manufacturer: Shenzhen Tuozhu Technology Co., Ltd.」。

## 2. Polymaker（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` / `unknown` | 官方 PolyMax PETG-ESD SDS 將 JF Polymers (Suzhou) Co., Ltd. 列為 supplier，地址在中國江蘇常熟；可驗證其產品供應／製造文件主體，但未找到官方公司登記或條款足以證明它就是品牌最上層營運法人。[2] |
| 最終母公司／股東／投資人 | `unknown` | 未找到可開啟的登記、申報或合格媒體來源。 |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 中國江蘇公司與常熟營運地址可證實；最終股權與是否有香港資本 unknown。[1][2] |
| 實際製造地 | `claim` | 官方 About 列常熟為 Headquarters、R&D、Production，Houston 亦列 Regional Office and Production；官方 Wiki 另稱 2024 年擴充美國生產並列出在 Houston 製造的品項。這是公司自述，沒有獨立工廠認證。[1][3] |
| 原料／關鍵零組件來源 | `unknown` | 已查官方文件只揭露材料成分／供應主體，未具名披露 NatureWorks、TotalEnergies Corbion 等樹脂供應商。 |

來源：

1. https://polymaker.com/about-polymaker/ — “About Polymaker” — Polymaker — accessed: 2026-12-02。原文：「Headquarters, R&D, Production … Changshu City, Jiangsu Province」。
2. https://polymaker.com/wp-content/tech-docs/PolyMax_%20PETG-ESD_SDS_US_EN.pdf — “PolyMax PETG-ESD Safety Data Sheet” — Polymaker — accessed: 2026-12-02。原文：「Supplier: JF Polymers (Suzhou) Co., Ltd.」。
3. https://wiki.polymaker.com/polymaker-products/about-polymaker — “About Polymaker” — Polymaker Wiki — accessed: 2026-12-02。原文：「In 2024, Polymaker expanded its U.S. manufacturing capabilities」。

## 3. eSUN（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | CQM 認證附件列深圳光華偉業股份有限公司（Shenzhen Esun Industrial Co., Ltd.）及其深圳地址，並列孝感市易生新材料有限公司為認證涵蓋場所。[1][2] |
| 最終母公司／股東／投資人 | `unknown` | 未找到可開啟且足以判定現行控制權的股權登記／交易所文件。 |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 深圳與湖北的中國法人／場所已由認證文件證實；是否有香港或其他境外股東 unknown。[2] |
| 實際製造地 | `verified` | CQM 證書附件將湖北省孝感市孝南區新華街 38 號列為孝感市易生新材料有限公司地址，認證範圍包含 PLA、PCL、3D 列印材料的研發與生產；這是本批研究中可直接驗證的生產場所。[2] |
| 原料／關鍵零組件來源 | `unknown` | 未找到官方文件具名披露特定樹脂供應商或牌號。 |

來源：

1. https://www.esun3d.com/about-us/ — “About Us” — eSUN — accessed: 2026-12-02。原文：「Shenzhen Esun Industrial Co., Ltd. was established in 2002」。
2. https://www.esun3d.com/uploads/ISO-three-system-certification-certificate-min1.pdf — 「管理體系認證證書及附件」 — 方圓標誌認證集團（CQM） — accessed: 2026-12-02。原文：「PLA、PCL、3D列印材料的研究開發、生產」。

## 4. SUNLU（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 深交所申報稿的發行人為安徽三綠科技股份有限公司，註冊地在安徽蕪湖；主要生產經營地址在廣東中山。申報稿並列全資／間接控制的珠海三綠、廣東三綠、香港三綠、越南 SUNILU 等主體。[1] |
| 最終母公司／股東／投資人 | `verified` | 申報稿稱江坤直接持有 48.69%，並透過員工持股平台控制 21.31%，合計控制 70.00% 表決權，為控股股東、實際控制人。[1] |
| 中國大陸／香港資本關聯 | `verified` | 品牌由中國境內發行人持有並受上述控制；香港三綠是集團境外子公司之一。這是公司結構證據，不把香港子公司另推成最終母公司。[1] |
| 實際製造地 | `verified` | 申報稿披露安徽蕪湖、廣東中山與越南生產基地；越南 SUNILU 的主營業務列「生產製造」，並有具體廠址。官方 About 的三地說法因此不再只靠行銷頁。[1][2] |
| 原料／關鍵零組件來源 | `verified` / `unknown` | 申報稿列主要原料為 PLA、PETG、ABS、UV 單體及低聚物等，但未具名披露樹脂供應商；供應商名稱仍 unknown。[1] |

來源：

1. https://reportdocs.static.szse.cn/UpFiles/rasinfodisc1/202606/RAS_202606_2219057E7AFF9808D74B789BC1B753A1B96BCD.pdf — 「安徽三綠科技股份有限公司首次公開發行股票並在創業板上市招股說明書（申報稿）」 — 深圳證券交易所 — accessed: 2026-12-02。原文：「江坤合計控制公司70.00%的表決權，為公司的控股股東、實際控制人」。
2. https://www.sunlu.com/about-us — “About Us” — SUNLU — accessed: 2026-12-02。原文：「three production bases in Anhui, Guangdong, and Vietnam」。

## 5. ELEGOO（線材、列印機）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方條款按地區列中國大陸的 Shenzhen Elegoo Technology Co., Ltd.、美國 ERLE LLC，以及中國大陸以外多數地區的 Hong Kong Aileku Technology Co., Limited；它們是區域簽約主體。[1] |
| 最終母公司／股東／投資人 | `unknown` | 條款只稱相關主體為 affiliates，未揭露持股鏈或最終控制人；未找到其他合格來源。 |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 深圳與香港營運主體可證實；其存在不等於最終資本來源，最終控制 unknown。[1] |
| 實際製造地 | `unknown` | Neptune X CE 證書列深圳 ELEGOO 為 manufacturer 並列深圳地址；這能驗證法規製造商身分，不足以證明該址是實際工廠。線材擠出地也未找到。[2] |
| 原料／關鍵零組件來源 | `unknown` | 未找到官方具名樹脂、面板、主板或其他關鍵零組件供應來源。 |

來源：

1. https://www.elegoo.com/pages/terms — “Terms of Use” — ELEGOO — accessed: 2026-12-02。原文：「Mainland China: Shenzhen Elegoo Technology Co., Ltd.」。
2. https://download.elegoo.com/04%20LCD%20Printer/0%20Certificates/CE/Neptune%20X/Shenzhen%20ELEGOO%20Neptune%20X%20CstarVH30C01%20CE%20Certificate.pdf — “CE Certificate — Neptune X” — C-star Testing & Certification — accessed: 2026-12-02。原文：「Manufacturer: Shenzhen ELEGOO Technology Co., Ltd.」。

## 6. Creality（線材、列印機）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 港交所招股書確認發行人深圳市創想三維科技股份有限公司於 2014 年依中國法律成立，註冊辦事處在深圳；香港銷售主體只是集團／區域主體，不能取代發行人。[1][2] |
| 最終母公司／股東／投資人 | `verified` | 招股書列陳春、敖丹軍、劉輝林、唐京科及其平台為控制股東集團，全球發售後預計合計控制約 69.2% 表決權；亦列深創投與 Tencent VC 等投資人。[1] |
| 中國大陸／香港資本關聯 | `verified` | 核心發行人、控制股東平台及主要生產設施均在中國大陸；香港是上市地且集團另有香港主體。此處不把上市地當成資本來源。[1] |
| 實際製造地 | `verified` | 招股書稱多數產品由自有設施製造，設施位於惠州、武漢、深圳；並稱 3D 列印機、雷射雕刻機、配件及「most of the 3D printing consumables」由集團內部製造。[1] |
| 原料／關鍵零組件來源 | `verified` | 招股書稱產品主要內製，但把若干結構件、電子零件的加工外包；未揭露線材樹脂品牌或這些零件的供應商名稱。[1] |

來源：

1. https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0520/2026052000023.pdf — “Shenzhen Creality 3D Technology Co., Ltd. — Prospectus” — Hong Kong Exchanges and Clearing — accessed: 2026-12-02。原文：「manufacturing facilities, located in Huizhou, Wuhan and Shenzhen」。
2. https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0528/2026052800049.pdf — “Articles of Association” — Hong Kong Exchanges and Clearing — accessed: 2026-12-02。原文：「Registered office: Shenzhen, the PRC」。

## 7. Prusament（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | Prusa 官方條款列 Prusa Research a.s.，公司編號 06649114，登記於布拉格市法院商業登記簿 Section B, Insert 23056。現有資料另列 Prusa Polymers a.s.，但已查來源沒有足以驗證兩者股權關係的文件。[1] |
| 最終母公司／股東／投資人 | `unknown` | 官方 About 只說公司創業初期沒有投資人／Kickstarter，不能證明今日股權；現行持股與 Prusa Polymers 的最終母公司 unknown。[2] |
| 中國大陸／香港資本關聯 | `unknown` | 沒有合格來源證明中國大陸或香港持股／收購；也不能把「未找到」寫成「沒有」。 |
| 實際製造地 | `claim` | 官方製造文章稱列印機、線材與樹脂在布拉格總部製造；2024 回顧另稱美國 Delaware 也生產部分 Prusament PLA/PETG。這是公司自述，未找到獨立認證範圍。[3][4] |
| 原料／關鍵零組件來源 | `claim` | 官方 Trust Center 稱大多數零件來自歐盟，官方製造文章亦承認仍有進口零件並說 SMT 電路板在內部生產；未具名披露 Prusament 樹脂供應商。[3][5] |

來源：

1. https://www.prusa3d.com/page/general-terms-and-conditions_231236/ — “General Terms and Conditions” — Prusa Research — accessed: 2026-12-02。原文：「Prusa Research a.s. … Identification No.: 06649114」。
2. https://www.prusa3d.com/page/about-us_77/ — “About Us” — Prusa Research — accessed: 2026-12-02。原文：「with no investors and no Kickstarter」。
3. https://blog.prusa3d.com/what-it-takes-to-manufacture-3d-printers-in-europe_91532/ — “What It Takes to Manufacture 3D Printers in Europe” — Prusa Research Blog — accessed: 2026-12-02。原文：「we manufacture our 3D printers, filaments, and resins right here」。
4. https://blog.prusa3d.com/the-great-recap-of-2024-in-prusa-research_110103/ — “The Great Recap of 2024 in Prusa Research” — Prusa Research Blog — accessed: 2026-12-02。原文：「Prusament is now being made in the USA using locally sourced materials」。
5. https://cdn.prusa3d.com/ja/p/trustcenter/ — “Trust Center” — Prusa Research — accessed: 2026-12-02。原文：「The vast majority of parts are sourced from the EU.」。

## 8. Overture（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` / `unknown` | 官方條款以 Overture 3D Technologies LLC 為網站／交易主體；官方聯絡頁列 10777 Westheimer Rd, Suite 159, Houston, Texas。未開啟到州政府登記，因此註冊州仍 unknown。[1][2] |
| 最終母公司／股東／投資人 | `unknown` | 未找到合格來源。 |
| 中國大陸／香港資本關聯 | `unknown` | 沒有來源證明中國大陸／香港持股、母公司或收購。 |
| 實際製造地 | `unknown` | PLA SDS 把 Overture LLC 與 Houston 地址列為 supplier (manufacturer)，但該地址與聯絡地址相同；文件沒有稱它是擠出工廠，不能把法規聯絡地址當實際廠址。[2][3] |
| 原料／關鍵零組件來源 | `unknown` | PLA SDS 未具名披露樹脂生產商或牌號。 |

來源：

1. https://overture3d.com/en-eu/policies/terms-of-service — “Terms of Service” — Overture — accessed: 2026-12-02。原文：「Overture 3D Technologies LLC」。
2. https://overture3d.com/pages/contact-us — “Contact Us” — Overture — accessed: 2026-12-02。原文：「10777 Westheimer Rd, Suite 159, Houston, TX 77042」。
3. https://wiki.overture3d.com/pla_sds.pdf — “PLA Safety Data Sheet” — Overture — accessed: 2026-12-02。原文：「Supplier (manufacturer): Overture LLC」。

## 9. JAYO（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 深交所申報稿直接把 JAYO 列為安徽三綠科技股份有限公司擁有的品牌；香港 JAYO International Holding 的存在可作區域主體，但不是最終母公司的證據。[1][2] |
| 最終母公司／股東／投資人 | `verified` | 品牌權利歸入安徽三綠發行人；江坤合計控制該公司 70.00% 表決權。這取代原資料的 parent unknown。[1] |
| 中國大陸／香港資本關聯 | `verified` | 品牌由中國安徽發行人持有；另有香港 JAYO 主體。香港主體與發行人間的精確持股鏈若未見附表，不另行臆測。[1][2] |
| 實際製造地 | `verified` | 申報稿把 JAYO 列為集團品牌，並披露集團在安徽蕪湖、廣東中山、越南的生產基地；但沒有逐 SKU 對應，因此只能寫「由該集團三地產能供應，單品產地 unknown」。[1] |
| 原料／關鍵零組件來源 | `verified` / `unknown` | 集團申報稿列 PLA、PETG、ABS 等主要原料類別；JAYO 個別產品的樹脂供應商／牌號 unknown。[1] |

來源：

1. https://reportdocs.static.szse.cn/UpFiles/rasinfodisc1/202606/RAS_202606_2219057E7AFF9808D74B789BC1B753A1B96BCD.pdf — 「安徽三綠科技股份有限公司首次公開發行股票並在創業板上市招股說明書（申報稿）」 — 深圳證券交易所 — accessed: 2026-12-02。原文：「公司自有品牌主要包括 SUNLU、JAYO、INSLOGIC、TECBEARS」。
2. https://jayo3d.com/pages/contact-us — “Contact Us” — JAYO — accessed: 2026-12-02。原文：「JAYO INTERNATIONAL HOLDING LIMITED」。

## 10. Kexcelled（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` / `unknown` | 官方聯絡頁明列 Kexcelled (Thailand) Co., Ltd.，但中國總部／南通工廠只列地點，沒有完整中國營運法人名稱；品牌上層法人與註冊地 unknown。[1] |
| 最終母公司／股東／投資人 | `unknown` | 未找到登記、申報或合格媒體來源。 |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 官方頁可證實蘇州總部、南通工廠及深圳辦公室的營運布局；這不證明最終股權來源。[1] |
| 實際製造地 | `claim` | 官方聯絡頁把中國江蘇南通地址明稱 factory，並列泰國 Kexcelled (Thailand) Co., Ltd. 地址；未找到獨立認證可核對生產範圍。[1] |
| 原料／關鍵零組件來源 | `unknown` | 官方 TDS 只稱 PLA／添加物類別，沒有具名樹脂供應商或牌號。[2] |

來源：

1. https://kexcelled3d.com/pages/contact — “Contact” — Kexcelled — accessed: 2026-12-02。原文：「Nantong Factory … Nantong City, Jiangsu Province, China」。
2. https://www.kexcelled3d.com/wp-content/uploads/2023/06/KEXCELLED-PLA-K5P-Technical-Date-Sheet-EN.pdf — “KEXCELLED PLA K5P Technical Data Sheet” — Kexcelled — accessed: 2026-12-02。原文：「Chemical name: Polylactic Acid」。

## 11. colorFabb（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方條款列 colorFabb B.V.、荷蘭 Belfeld 地址及 KvK 53498607。[1] |
| 最終母公司／股東／投資人 | `unknown` | 官方 About 稱創辦人 Ruud Rouleaux 同時是 Helian Polymers 的 CEO／owner，另有官方頁稱 colorFabb 始於 Helian Polymers 的專案；這不足以證明目前股權鏈或最終母公司。[3] |
| 中國大陸／香港資本關聯 | `unknown` | 未找到中國大陸／香港持股或收購的合格證據。 |
| 實際製造地 | `claim` | 官方製造頁宣稱從塑膠粒到成品皆由荷蘭團隊完成；可把現有 unknown 改成公司自述的 Netherlands，但不可提升為獨立 verified。[2] |
| 原料／關鍵零組件來源 | `claim` | 官方材料頁稱使用 Eastman Amphora 共聚酯；PLA/PHA 配方頁則未公開完整供應鏈。只可記錄具名的 Eastman 材料家族，不外推所有品項。[3] |

來源：

1. https://colorfabb.com/terms-conditions — “Terms & Conditions” — colorFabb — accessed: 2026-12-02。原文：「colorFabb B.V. … CoC (KvK) number: 53498607」。
2. https://support.colorfabb.com/hc/en-150/articles/360002291878-What-sets-colorFabb-materials-apart-from-the-rest — “What sets colorFabb materials apart from the rest?” — colorFabb Support — accessed: 2026-12-02。原文：「From raw pellets to finished products, all is done by our team in the Netherlands」。
3. https://support.colorfabb.com/hc/en-150/articles/360002291898--PLA-and-PHA-How-come-you-know-this-for-sure — “PLA and PHA: How come?” — colorFabb Support — accessed: 2026-12-02。原文：「colorFabb started out as a project of Helian Polymers」。

## 12. Fiberlogy（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方條款列 Fiberlab S.A.，地址 Brzezie, Poland，登記於 KRS 0000533098。[1] |
| 最終母公司／股東／投資人 | `unknown` | 未找到可開啟的 KRS 股東資料、申報或合格媒體來源。 |
| 中國大陸／香港資本關聯 | `unknown` | 沒有來源證明中國大陸／香港持股或收購。 |
| 實際製造地 | `claim` | 官方 About 稱 Fiberlogy 是位於波蘭、靠近 Kraków 的歐洲線材製造商；未見獨立生產場所認證。[2] |
| 原料／關鍵零組件來源 | `claim` / `unknown` | 官方只稱原料來自 trusted suppliers，未具名供應商或樹脂牌號。[2] |

來源：

1. https://fiberlogy.com/en/terms-and-conditions/ — “Terms and Conditions” — Fiberlogy — accessed: 2026-12-02。原文：「FIBERLAB S.A. … KRS number 0000533098」。
2. https://fiberlogy.com/en/about-us/?baner_home=quality_en — “About Us” — Fiberlogy — accessed: 2026-12-02。原文：「European manufacturer based in Poland, near Krakow」。

## 13. ERYONE（線材）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方 About 自稱 Shenzhen Eryone Technology Co., Ltd. 並列深圳為 headquarters；這可確認官方營運主體名稱與地址，但未查到官方登記摘錄。[1] |
| 最終母公司／股東／投資人 | `unknown` | 未找到合格來源。 |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 深圳營運主體可證實；最終股權與香港資本 unknown。[1] |
| 實際製造地 | `unknown` | 官方頁有「smart manufacturing」等概括說法，但沒有可定位的工廠地址或認證範圍。 |
| 原料／關鍵零組件來源 | `unknown` | 未具名披露樹脂供應商或牌號。 |

來源：

1. https://www.eryone.com/about-us/ — “About Us” — ERYONE — accessed: 2026-12-02。原文：「Headquarters: Shenzhen Eryone Technology Co., Ltd.」。

## 14. GEEETECH（線材、列印機）

| 欄位 | 證據等級 | 結論 |
|---|---|---|
| 營運法律主體／註冊地 | `verified` | 官方聯絡頁列香港 GETECH CO., LIMITED 與 Shenzhen Getech Technology Co., Ltd.；官方 A10 手冊亦使用深圳公司名稱。兩者關係未揭露。[1][2] |
| 最終母公司／股東／投資人 | `unknown` | 未找到持股鏈、最終控制人或合格投資報導。 |
| 中國大陸／香港資本關聯 | `verified` / `unknown` | 深圳與香港營運主體均可證實；不能由此判定資本來源或哪一家是母公司。[1] |
| 實際製造地 | `unknown` | 手冊提到產品經 factory test，但沒有工廠地址、認證範圍或委外資訊；線材與列印機均 unknown。[2] |
| 原料／關鍵零組件來源 | `unknown` | 未找到線材樹脂或列印機關鍵零組件的官方具名來源。 |

來源：

1. https://www.geeetech.net/contactus.html — “Contact Us” — GEEETECH — accessed: 2026-12-02。原文：「Shenzhen Getech Technology Co., Ltd.」。
2. https://www.geeetech.com/Documents/A10%20User%20Manual_V2.0.pdf — “A10 User Manual V2.0” — GEEETECH — accessed: 2026-12-02。原文：「SHENZHEN GETECH TECHNOLOGY CO., LTD」。

