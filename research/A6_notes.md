# A6 台灣線材價格來源研究筆記

查核日期：2026-12-02。只收錄台灣商店以 TWD 銷售、商品頁本身有重量文字、可由現有 'scripts/lib/prices.mjs' 擷取單一價格，且商品與資料端點未被 robots.txt 禁止的項目。

## 收錄結果

共 16 筆，未與 'src/data/price-sources.yaml' 的現有商品頁重複。以專案擷取器重跑的結果如下：

| 品牌／商品 | 頁面重量文字 | 方法 | 擷取價格 |
|---|---|---|---:|
| [Mastech 達億 PLA+ PRO BASIC](https://mastech3d.shopstore.tw/item/69546807637a7e048) — 達億3D列印官方商店（accessed: 2026-12-02） | '每卷重量 1kg' | 'html-pattern' | 588 |
| [PING Super PLA 1kg](https://ping3dp.waca.ec/product/detail/1564661/PING-Super-PLA-Filament-1kg) — PING 3D PRINTER 官方商店（accessed: 2026-12-02） | '線徑／重量 1.75 mm／1 kg' | 'json-ld' | 850 |
| [SpiderMaker 高光 PLA 2.0 隕鐵黑](https://www.3dspidermaker.com/zh-hant/products/high-gloss-pla-filament-meteorite-black-v2-1) — SpiderMaker 官方商店（accessed: 2026-12-02） | '線材淨重 1kg' | 'json-ld' | 690 |
| [SpiderMaker PETG 碳黑](https://www.3dspidermaker.com/zh-hant/products/petg-black) — SpiderMaker 官方商店（accessed: 2026-12-02） | '線材淨重 1kg' | 'json-ld' | 590 |
| [SpiderMaker SpiderFlex TPE 碳黑](https://www.3dspidermaker.com/zh-hant/products/spiderflex-tpe-3dp-filament-coal-black) — SpiderMaker 官方商店（accessed: 2026-12-02） | '[重量] 500g' | 'json-ld' | 890 |
| [BotFeeder neo-PLA 系列](https://3dmart.com.tw/products/botfeeder-neo-pla-series-175) — 3DMart 三帝瑪（accessed: 2026-12-02） | '1.75mm 淨重 1 kg' | 'shopify' | 400 |
| [Bambu Lab PLA 系列](https://3dmart.com.tw/products/bambu-lab-pla-filament-series) — 3DMart 三帝瑪（accessed: 2026-12-02） | '線材淨重 1 公斤' | 'shopify'，variant '有料盤' | 450 |
| [Bambu Lab PLA 霧面系列](https://3dmart.com.tw/products/bambu-lab-pla-matte-filament-series) — 3DMart 三帝瑪（accessed: 2026-12-02） | '線材淨重 1 公斤' | 'shopify' | 450 |
| [Bambu PLA Glow 夜光](https://www.3dpbase.com/shop/bambu-pla-glow/) — 3D 列印基地站（accessed: 2026-12-02） | '💡商品重量:1kg(淨重)' | 'woocommerce' | 600 |
| [ColorFabb WoodFill Fine](https://3dmart.com.tw/products/colorfabb-woodfill) — 3DMart 三帝瑪（accessed: 2026-12-02） | '淨重 Net Weight 0.6KG' | 'shopify' | 2,080 |
| [ColorFabb Corkfill](https://3dmart.com.tw/products/colorfabb-corkfill) — 3DMart 三帝瑪（accessed: 2026-12-02） | '淨重 Net Weight 650g' | 'shopify' | 1,850 |
| [Prusament PLA 1KG](https://realfun3d.com/product/%e3%80%90prusa-fdm%e3%80%91prusament-pla%ef%bc%8c1kg/) — 睿坊國際 RealFun（accessed: 2026-12-02） | '【Prusa FDM】Prusament PLA，1KG' | 'woocommerce' | 1,500 |
| [Prusament ASA 850g](https://realfun3d.com/product/%e3%80%90prusa-fdm%e3%80%91prusament-asa%ef%bc%8c850g/) — 睿坊國際 RealFun（accessed: 2026-12-02） | '【Prusa FDM】Prusament ASA，850g' | 'woocommerce' | 1,500 |
| [Raise3D Premium 高級 PLA](https://shop.kidendesign.com/products/raise3d-premium-pla) — 起點設計 KIDEN DESIGN（accessed: 2026-12-02） | '重量: 1,000g' | 'json-ld' | 990 |
| [SUNLU PLA 3D列印耗材](https://www.ruten.com.tw/item/22507739094075/) — 露天市集／福來商行（accessed: 2026-12-02） | 'PLA/1KG/透明色' | 'json-ld' | 680 |
| [Kexcelled PETG 專區](https://www.ruten.com.tw/item/21632270583009/) — 露天市集／3DEX 三德列印（accessed: 2026-12-02） | 'PETG 1.75mm 1KG' | 'json-ld' | 700 |

## robots.txt 結果

- [3DMart robots.txt](https://3dmart.com.tw/robots.txt) —「3DMart Shopify storefront robots.txt」（accessed: 2026-12-02）：'/products/...' 與本次使用的 '/products/...json' 未被 'TW3DPInfoBot'、'GPTBot' 或 'ChatGPT-User' 適用的規則禁止。
- [SpiderMaker robots.txt](https://www.3dspidermaker.com/robots.txt) —「SpiderMaker Shopline robots.txt」（accessed: 2026-12-02）：'GPTBot' 與通用規則禁止的是後台、訂單、API 與查詢型路徑；本次三個 '/zh-hant/products/...' 路徑未被禁止。
- [PING robots.txt](https://ping3dp.waca.ec/robots.txt) —「PING 3D PRINTER robots.txt」（accessed: 2026-12-02）：通用規則禁止訂單、付款、會員與搜尋等路徑；'/product/detail/...' 未被禁止。
- [RealFun robots.txt](https://realfun3d.com/robots.txt) —「RealFun WooCommerce robots.txt」（accessed: 2026-12-02）：商品頁與 '/wp-json/wc/store/v1/products/...' 未被通用規則禁止。
- [KIDEN DESIGN robots.txt](https://shop.kidendesign.com/robots.txt) —「KIDEN DESIGN shop robots.txt」（accessed: 2026-12-02）：商品路徑未被禁止，且標示 'ai-input=yes'。
- [3D 列印基地站 robots.txt](https://www.3dpbase.com/robots.txt) —「3DPBASE WooCommerce robots.txt」（accessed: 2026-12-02）：商品頁與 WooCommerce Store API 路徑未被禁止。
- [露天市集 robots.txt](https://www.ruten.com.tw/robots.txt) —「Ruten robots.txt」（accessed: 2026-12-02）：本次使用的 '/item/<id>/' 路徑未被通用規則禁止。
- [Mastech 商店 robots.txt](https://mastech3d.shopstore.tw/robots.txt) —「Mastech ShopStore robots.txt」（accessed: 2026-12-02）：請求回傳 HTTP 404，因此沒有對商品路徑的明示 'Disallow' 規則。

上述站點均沒有對 'ChatGPT-User' 另設會禁止本次路徑的規則。

## 已檢查但未收錄

| 品牌／頁面 | 未收錄原因 |
|---|---|
| [3DPW PLA 1.75mm 1kg](https://www.3dprow.com/products/pla-175%E7%B7%9A%E6%9D%90-1kg) — 3DPW 祥貿科技（accessed: 2026-12-02） | 頁面顯示 'NT$750~1000'，但 JSON-LD 只給 750，且現有 variant 邏輯無法從該 Product offer 選到特定顏色價格；為避免把區間低價當成特定變體價格而排除。 |
| [Prusament PETG 1KG](https://realfun3d.com/product/%e3%80%90prusa-fdm%e3%80%91prusament-petg%ef%bc%8c1kg/) — 睿坊國際 RealFun（accessed: 2026-12-02） | WooCommerce Store API 回傳 'price_range' 1500–1600，但現有 WooCommerce 擷取器不支援變體選擇，所以只保留價格單一的 Prusament PLA 與 ASA。 |
| [SpiderMaker PETG 1kg](https://ping3dp.waca.ec/product/detail/2580777/SPIDER-MAKER-PETG-1kg) — PING 3D PRINTER（accessed: 2026-12-02） | JSON-LD 可擷取 700，頁面也有 '1.75 mm／1 kg'，但 availability 為 'OutOfStock'；已收錄 SpiderMaker 官方商店的現行 PETG 頁面，故不再收這筆售罄重複來源。 |
| [SUNLU PLA 絲綢漸變](https://www.feasun3d.com/product/sunlu-pla-silk-ryg-color-filament/) — 羽耀科技（accessed: 2026-12-02） | 頁面有 '〖重量〗1kg' 與 TWD 價格，但 [羽耀 robots.txt](https://www.feasun3d.com/robots.txt) —「FEASUN robots.txt」（accessed: 2026-12-02）對 'GPTBot' 明確 'Disallow: /'，不符要求。 |
| [Bambu PLA Basic](https://www.feasun3d.com/product/bambu-pla-basic/) — 羽耀科技（accessed: 2026-12-02） | 頁面有 '重量 1000 公克'，但同一 robots.txt 封鎖 'GPTBot'。 |
| [ELEGOO PLA 露天商品](https://www.ruten.com.tw/item/22640783352574/) — 露天市集（accessed: 2026-12-02） | 商品有多種 1000g 變體，價格範圍為 416–3119；JSON-LD 只有區間 offer，現有擷取器無法選中單一變體。 |
| [Creality Hyper PLA 露天商品](https://www.ruten.com.tw/item/22446199036680/) — 露天市集（accessed: 2026-12-02） | JSON-LD 可擷取 852，但頁面只在標題以「線軸尺寸 1KG」表述，無法可靠確認為線材淨重。 |
| [Protopasta 不鏽鋼 PLA](https://www.ruten.com.tw/item/21915803460841/) — 3DPW 露天賣場（accessed: 2026-12-02） | 頁面同時有 125g 與 500g，而 JSON-LD 價格為 771950；不符合合理價格檢查，也無法選定重量變體。 |
| [ColorFabb 金屬線材露天商品](https://www.ruten.com.tw/item/21506438241129/) — 露天市集（accessed: 2026-12-02） | 750g 與 1500g 變體對應 2190–5320 價格範圍，JSON-LD 無法選定變體；改收價格單一、淨重明確的 3DMart WoodFill 與 Corkfill。 |
| [Pancolour 官方網站](https://pancolourink.com/) —「Pancolour」（accessed: 2026-12-02） | 未找到同時具備 TWD 零售價、淨重文字與現有擷取器可讀價格的商品頁。 |
| [Mastech 3D 列印線材總覽](https://www.mastech3d.com/3d-printing-filament) —「3D 列印線材全品項」（accessed: 2026-12-02） | 總覽頁是含多個商品價格的 ItemList，不適合直接擷取；改用官方 ShopStore 的單一 PLA+ PRO BASIC 商品頁與專用價格 regex。 |

## 其他優先品牌

- 'jayo'、'kingroon'、'geeetech'、'r3d'：檢查了 'brands.yaml' 所列露天／蝦皮通路與搜尋頁。本輪看到的商品為多變體價格、無法用現有擷取器選中重量變體，或無法確認賣家為官方／授權／專業通路，未收錄。檢查入口：[露天 PLA+ 線材搜尋](https://www.ruten.com.tw/search/pla%2B%E7%B7%9A%E6%9D%90/?cateid=00090013)（「pla+線材 - 露天市集」，accessed: 2026-12-02）、[露天 3D TPU 耗材搜尋](https://www.ruten.com.tw/search/3d%20tpu%E8%80%97%E6%9D%90/?cateid=00090014)（「3d tpu耗材 - 露天市集」，accessed: 2026-12-02）。
- 'anycubic'：檢查 [iOPEN Mall Anycubic PLA 商品](https://mall.iopenmall.tw/043780/index.php?action=product_detail&prod_no=P4378006571303)（「ANYCUBIC 高強度高韌性 3D 列印耗材」，accessed: 2026-12-02）；頁面標題無淨重，本輪未驗證到同時滿足淨重與機讀單一價格的資料。
- 'eryone'：檢查 [Coupang ERYONE 1.75mm 1kg](https://www.tw.coupang.com/products/ERYONE-3D%E5%88%97%E5%8D%B0%E7%B7%9A%E6%9D%90-1.75mm-1kg%2C-%E9%87%91%E8%89%B2-21001900509863?categoryId=550134&itemId=21003228176841&sourceType=CATEGORY&vendorItemId=21071215395340)（「ERYONE 3D列印線材 1.75mm 1kg」，accessed: 2026-12-02）；頁面顯示缺貨且為跨境商品，未收錄為台灣商店的週更新來源。
- 'fiberlogy'、'overture'、'spectrum'：本輪未查到同時滿足台灣商店、TWD、淨重與機讀價格的商品頁，保留為「未查到可靠資料」，不以海外官網價格代填台灣價。

## 驗證方式

- JSON-LD：'extractJsonLdPrice(html, { variant })'
- Shopify：'extractShopifyPrice(json, { variant })'
- WooCommerce：'extractWooPrice(json)'
- regex：'extractPatternPrice(html, pattern)'
- 全數再經 'assertSane(price, weight_g)' 檢查。
- 'research/A6_price_sources.yaml' 以專案已安裝的 'yaml' 套件解析，並檢查 ID 唯一、品牌 ID 存在、方法必要欄位齊全，以及重跑價格與 'extracted_price' 一致。
