# A7 常用零件與耗材研究備註

## 研究口徑

- `claim`：`A7_parts_listings.yaml` 的商品名稱、規格、價格、數量、品牌與產地欄位都是賣場頁面的當期自述或逐字引文，不代表本站已獨立驗證。
- `verified`：價格均採未計運費、未套用優惠券的頁面標價，存取日統一記為 `2026-12-02`；找不到符合條件的選項或尺寸時標示 `unknown`，不以照片、售價或相似商品推測規格與產地。
- `verified`：長度不足 1 m、但賣場以「一條／一段」販售的 PTFE 管與同步帶，在 YAML 使用 `pack_qty: 1`、`pack_unit: pcs`，實際長度保留在 `spec` 與 `qty_quote`，避免把 10 cm 或 62 cm 虛報成整數公尺。

## robots.txt 與可存取性

`verified`：以下 robots.txt 均只檢查一次，存取日皆為 `2026-12-02`。

| 網站 | 結果 |
|---|---|
| [3DPW robots.txt](https://www.3dprow.com/robots.txt) | `verified`：商品路徑未禁止 GPTBot、ChatGPT-User 或 ClaudeBot；`Content-Signal` 允許 `search` 與 `ai-input`。 |
| [iCShop robots.txt](https://www.icshop.com.tw/robots.txt) | `verified`：未禁止三種指定 bot；一般商品頁可抓取，帶搜尋參數的 `/products?...query=...` 除外。 |
| [錦華電子 robots.txt](https://jin-hua.com.tw/robots.txt) | `verified`：網址回傳一般 HTML 頁而非有效 robots 規則；商品頁本身可開啟。 |
| [iOPEN Mall robots.txt](https://mall.iopenmall.tw/robots.txt) | `verified`：商品明細路徑未被禁止；站內 API 路徑被禁止。 |
| [3D ONION robots.txt](https://www.3d-onion.com/robots.txt) | `verified`：商品頁未被禁止；規則禁止 `/images` 與 `/state`。 |
| [3DMart robots.txt](https://3dmart.com.tw/robots.txt) | `verified`：商品頁可抓取；購物車、帳戶、結帳與部分內部路徑被禁止。 |
| [起點設計 robots.txt](https://shop.kidendesign.com/robots.txt) | `verified`：商品頁未被禁止，且 `Content-Signal` 允許 `ai-input`；帳戶、購物車等路徑被禁止。 |
| [Infinity3DP robots.txt](https://www.infinity3dp.com/robots.txt) | `verified`：商品頁未被禁止；WordPress 後台與 WooCommerce 內部路徑被禁止。 |
| [振宇五金 robots.txt](https://shop.zhenyu.com.tw/robots.txt) | `verified`：未列出禁止規則，商品頁可開啟。 |
| [PinRui robots.txt](https://pinrui.com.tw/robots.txt) | `verified`：ClaudeBot 與 GPTBot 均被禁止存取 `/`，因此跳過。 |
| [100Y robots.txt](https://www.100y.com.tw/robots.txt) | `verified`：GPTBot 與 ClaudeBot 均被禁止存取 `/`，因此跳過。 |
| [QTS robots.txt](https://shop.qts.tw/robots.txt) | `verified`：伺服器回覆 403，視為阻擋自動存取並跳過。 |
| [酷澎 robots.txt](https://www.tw.coupang.com/robots.txt) | `verified`：robots 未禁止商品路徑，但商品頁回覆 403 Access Denied，故跳過。 |
| [新時代 robots.txt](https://shop.newtime.tw/robots.txt) | `verified`：商品路徑可抓取；候選乾燥劑頁在未能確定變體時顯示 `NT$0.00`，因此未收錄。 |

## 各品項選購要點與覆蓋缺口

### `heat-set-insert-m3`

- `verified`：塑膠件的預留孔應比嵌件長度多至少兩個牙距；凸柱直徑可先以嵌件直徑的 2–3 倍作設計起點，再依材料與負載驗證。來源：[SPIROL — How to Design the Proper Hole for Heat / Ultrasonic Inserts](https://www.spirol.com/resources/white-papers/how-to-design-the-proper-hole-for-heat-ultrasonic-inserts/)，accessed: `2026-12-02`。
- `verified`：列印孔的實際尺寸可能小於 CAD 設計值，應以所用列印機、材料和方向印測試片，再決定孔徑，不宜只照名目尺寸。來源：[CNC Kitchen — Tips & Tricks for Heat-Set Inserts](https://www.cnckitchen.com/blog/tips-and-tricks-for-heat-set-inserts)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：本輪有 2 個 M3 選項；3DPW 同頁另列 M2.5、M4、M5，iCShop 同頁另列 M2、M2.5，但沒有收錄 M4 的第二家可比價來源。

### `magnet-6x3`

- `verified`：N35、N42、N52 是材料等級；較高等級代表較高的最大磁能積，不等於尺寸或鍍層相同，購買時仍要分別核對直徑、厚度與表面處理。來源：[K&J Magnetics — Neodymium Magnet Specifications](https://www.kjmagnetics.com/neodymium-magnet-specifications.asp)，accessed: `2026-12-02`。
- `verified`：等級尾碼與工作溫度能力有關；最高工作溫度與居里溫度不是同一數值，高溫環境應依磁鐵的實際等級查表。來源：[K&J Magnetics — Temperature and Neodymium Magnets](https://www.kjmagnetics.com/blog/temperature-and-neodymium-magnets)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：找到 2 個 6×3 mm 選項；本輪可驗證的同一商品頁未同時提供 6×2、8×3 或 10×3 mm 變體。

### `screw-m3-socket`

- `verified`：A2-70 是不鏽鋼材料／強度標示，12.9 則是碳鋼或合金鋼扣件的機械性能等級；兩者不應視為同一規格，應按耐蝕與強度需求選擇。來源：[Bossard — Hex socket head cap screws, fully threaded](https://www.bossard.com/in-en/eshop/screws-and-bolts-with-internal-drive/hex-socket-head-cap-screws-fully-threaded/p/610/)，accessed: `2026-12-02`；[Bossard — Property classes for screws (PDF)](https://www.bossard.com/in-en/-/media/bossard-group/website/documents/technical-resources/en/f-013-en.pdf)，accessed: `2026-12-02`。
- `verified`：ISO 898-1 的強度標記通常只對 M5 以上六角穴螺絲有強制要求，因此 M3 螺絲頭未標 12.9 不能單獨證明或否定其等級，仍需看賣方／製造商規格。來源：[Bossard — Property classes for screws (PDF)](https://www.bossard.com/in-en/-/media/bossard-group/website/documents/technical-resources/en/f-013-en.pdf)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：目前 1 個是 M3×4 mm 圓柱頭、另 1 個是 M3×6 mm 平頭，兩者均為頁面宣稱的 304 不鏽鋼、10 入；未收錄 12.9 級或多長度組合包。

### `bearing-608zz`

- `verified`：608ZZ 的名目尺寸為內徑 8 mm、外徑 22 mm、寬 7 mm；購買前應三者一起核對，不能只看「608」。來源：[NTN Bearing Finder — 608ZZ](https://bearingfinder.ntnamericas.com/item/deep-groove-ball-bearings/single-row-radial-ball-bearings/608zz)，accessed: `2026-12-02`。
- `verified`：NTN 將 608ZZ 列為兩側金屬防塵蓋的深溝滾珠軸承；ZZ 與橡膠密封型不是同一封閉形式，粉塵環境與轉速需求不同時要核對後綴。來源：[NTN Bearing Finder — 608ZZ](https://bearingfinder.ntnamericas.com/item/deep-groove-ball-bearings/single-row-radial-ball-bearings/608zz)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：兩筆均來自同一家賣場，分別為頁面宣稱的日本進口 NSK 與大陸製無品牌款，缺少第二家獨立通路的當期可比價頁。

### `nozzle-brass-04`

- `verified`：E3D 的 V6 0.4 mm 黃銅噴嘴資料標示最高 300°C，且不耐磨耗；若要印含碳纖或玻纖填料，黃銅不適合作為長期使用的噴嘴材料。來源：[E3D — V6 Nozzle Support](https://beta.e3d-online.com/pages/e3d-classics-support-v6-nozzle)，accessed: `2026-12-02`。
- `verified`：V6 噴嘴需依材料所需溫度熱鎖緊，E3D 指定鎖緊扭矩為 2 Nm；「M6 牙」本身不足以保證 MK8、V6 或特定 Creality 熱端的總長與密封位置相容。來源：[E3D — V6 Nozzle Support](https://beta.e3d-online.com/pages/e3d-classics-support-v6-nozzle)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：找到 1 個 CR-10S Pro V2 專用款與 1 個 MK8 平頭款；沒有把標示缺乏、規格無法對應確切變體的低價多尺寸頁納入。

### `nozzle-hardened-04`

- `verified`：E3D 的 0.4 mm 硬化鋼 V6 噴嘴資料標示最高 350°C 且耐磨，適合磨耗性線材；仍須先確認噴嘴牙型與熱端幾何相容。來源：[E3D — V6 Nozzle Support](https://beta.e3d-online.com/pages/e3d-classics-support-v6-nozzle)，accessed: `2026-12-02`。
- `claim`：3DMart 的 Bambu A1 系列頁面對一般 CF／GF 線材建議 0.6 mm 硬化鋼噴嘴以降低堵塞與磨耗，並只對頁面明列已測試的 Bambu PLA-CF、PETG-CF 建議 0.4 mm；這是賣家頁面的技術自述。來源：[3DMart — 拓竹 Bambu Lab 硬化鋼噴嘴系列](https://3dmart.com.tw/collections/equipment/products/hotend-assembly-a1series)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：2 筆都是特定 Bambu 機型用零件（A1、X1E）；未找到同時符合 robots、可選定 0.4 mm、可確認即時價格的通用 MK8／V6 硬化鋼頁。

### `ptfe-tube-2x4`

- `verified`：供 1.75 mm 線材使用的 Bowden 管常見標示為內徑 2 mm、外徑 4 mm；購買時應確認賣場的「2×4」順序是否為內徑×外徑。來源：[D-Force — 3D印表機噴頭詳解 (PDF)](https://3dprow.com/Dforce/Knowledge/3D%E5%8D%B0%E8%A1%A8%E6%A9%9F%E5%99%B4%E9%A0%AD%E8%A9%B3%E8%A7%A3%28D-Force%29.pdf)，accessed: `2026-12-02`。
- `verified`：管端應以專用切管器切成平整垂直面並完全推到底；斜切或未貼緊噴嘴會留下間隙，增加進料阻力與堵塞風險。來源：[D-Force — 3D印表機噴頭詳解 (PDF)](https://3dprow.com/Dforce/Knowledge/3D%E5%8D%B0%E8%A1%A8%E6%A9%9F%E5%99%B4%E9%A0%AD%E8%A9%B3%E8%A7%A3%28D-Force%29.pdf)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：兩筆都是短管（10 cm、62 cm），沒有可確認為整卷或整公尺且能對應確切變體價格的第二種包裝。

### `pei-sheet`

- `verified`：冷床可用約 90% IPA 清潔 PEI；Prusa 明確提醒不要在粉體塗層紋理板與 satin 板使用丙酮，表面類型不同時清潔規則也不同。來源：[Prusa Knowledge Base — First layer issues](https://help.prusa3d.com/article/first-layer-issues_1804)，accessed: `2026-12-02`。
- `verified`：PETG 等材料在光滑 PEI 上可能黏得過強，可薄塗 PVA 膠作分離層；列印完成後先讓鋼板冷卻再彎折取件。來源：[Prusa Knowledge Base — Print surface preparation](https://help.prusa3d.com/article/print-surface-preparation_686951?product=mk3-9s)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：兩筆尺寸分別為 220×220 mm 通用組與 265×265 mm Creality Hi 板；未涵蓋常見 235×235、256×256 或 310×310 mm 的獨立比價。

### `bed-adhesive`

- `verified`：平台膠應在乾淨、冷卻的列印面薄而均勻塗布；Magigoo 的使用說明要求依指定材料使用，殘膠以水清理並直立存放。來源：[Magigoo — Magigoo Flex Instructions](https://magigoo.com/magigoo-flex-instructions/)，accessed: `2026-12-02`。
- `verified`：平台膠不只用於增加黏著，對 PETG 在光滑 PEI 上也可作分離層，避免材料與表面過度黏合。來源：[Prusa Knowledge Base — First layer issues](https://help.prusa3d.com/article/first-layer-issues_1804)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：有 2 款 50 ml 液態專用膠，但未收錄口紅膠，也未能以獨立測試比較兩款對不同列印面與線材的效果。

### `ca-glue`

- `verified`：PLA 黏合前應讓接合面乾淨、乾燥並適度粗化；瞬間膠適合密合接縫，壓合時間與完全固化時間仍應遵照該膠款說明。來源：[Loctite — How to glue PLA: Tips and techniques](https://www.loctiteproducts.com/ideas/build-things/how-to-glue-pla-tips-and-techniques-for-3d-printing-projects.html)，accessed: `2026-12-02`。
- `verified`：凝膠型 CA 不易流淌，3M CA50 技術資料標示可填補最高約 0.020 in 的小間隙；大縫仍不應只靠瞬間膠補土。來源：[3M — Scotch-Weld Instant Adhesive CA50 Gel Technical Data Sheet (PDF)](https://multimedia.3m.com/mws/media/2365874O/3m-scotch-weld-instant-adhesive-ca50-gel.pdf)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：兩筆均為凝膠／糊狀小包裝，未收錄低黏度液態 CA 或附促進劑的套組。

### `desiccant`

- `verified`：主動加熱乾燥與密封保存是兩個不同功能；選購時要分辨產品是乾燥器、儲存盒或兩者組合，並核對可容納的線材捲尺寸。來源：[Polymaker — PolyDryer](https://polymaker.com/product/polydryer/)，accessed: `2026-12-02`；[Polymaker — PolyDryer User Manual (PDF)](https://polymaker.com/wp-content/uploads/PolyDryer-User-Manual-1117_20240516.pdf)，accessed: `2026-12-02`。
- `verified`：可重複烘乾的矽膠仍須依該產品說明設定溫度與時間，不宜把某品牌的再生條件套用到所有指示型矽膠。來源：[Wisedry — Silica Gel Beads Instructions](https://wisedry.com/moisture-control-guides/silica-gel-beads-instructions/)，accessed: `2026-12-02`；[Wisedry — How to Recharge](https://wisedry.com/how-to-recharge/)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：可確認變體與價格的 2 筆都是設備（四捲加熱乾燥箱、25 L 防潮箱）；散裝可再生矽膠候選頁無法確認所選變體價格，因此未收錄。

### `gt2-belt-6mm`

- `verified`：Gates PowerGrip GT2 的此規格為 2 mm 節距、6 mm 寬；購買時應同時核對節距與寬度，不能只憑外觀與 T2.5、S2M 等其他齒形互換。來源：[Gates — PowerGrip GT2 2MR-06](https://www.gates.com/us/en/power-transmission/synchronous-belts/rubber-synchronous-belts.p.9396-000000-000000.v.9396-00009.html)，accessed: `2026-12-02`。
- `verified`：同步帶型號中的節距長度與帶寬是不同欄位；下單前還要分清開放式直條與封閉環形帶，前者需把夾持／固定端所需長度算入。來源：[Gates — Belt Identification Chart (PDF)](https://www.gates.com/content/dam/documents-library/application-specs/gatescorporationbeltidchart.pdf)，accessed: `2026-12-02`。
- `unknown` 覆蓋缺口：2 筆都以 10 cm 為一個下單單位且來自同一家賣場；缺少第二家可確認連續裁切規則與當期單價的台灣通路。
