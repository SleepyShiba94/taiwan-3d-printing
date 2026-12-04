# Q1 程式碼稽核（2026-12-04）

範圍：目前工作樹的 `src/`、`src/data/`、`scripts/`、`tests/`、`.github/workflows/`，以及最新現有的 `dist/`。成品檢查涵蓋 57 個 HTML；長度以 Unicode code point 計算。這是唯讀稽核，未執行會改寫 `dist/` 的 build；只執行現有成品的靜態檢查與 `node scripts/check-links.mjs`。

## 1. Accessibility（WCAG 2.2 AA）

- [P2] 全站焦點框在亮色背景未達 3:1 — `src/styles/global.css:41`：`:focus-visible { outline: 3px solid #e28a00; outline-offset: 3px; }`；實算 `#e28a00` 對 `--surface #fff` 2.67:1、對 `--bg #f5f7f8` 2.48:1、對 `--surface-soft #eef3f3` 2.38:1，對亮色 `--accent #006b68` 也只有 2.38:1；深色 accent `#56c8c2` 更只有 1.33:1 — 鍵盤使用者在按鈕、篩選 chip 或白底卡片上可能看不清目前焦點 — 改成能對相鄰底色達 3:1 的雙層 focus ring（例如內白外深色），或分別為亮／暗主題與 accent 控件指定焦點色，並加入對比測試。
- [P2] 43 張表中 42 張沒有可存取名稱 — `src/pages/tools.astro:82`：`<table class="responsive-table material-table">`；`src/pages/prices.astro:36`：`<table class="responsive-table compact price-table">`；全站只有 `src/pages/filaments/compare.astro:57` 用 `aria-label="線材品牌比較表"`，自動掃描結果為 `tables=43, noName=42` — 螢幕閱讀器的表格清單只會顯示「表格」，同頁多表（價格 4 張、零件 12 張、NCC 7 張）特別難辨認 — 每張表加 `<caption>`（可視或 visually-hidden），或以唯一的 `aria-labelledby` 指向該材料／品牌／零件的標題。
- [P2] 計算結果的 `output for` 指向表單而不是輸入控制項 — `src/pages/tools.astro:29-46` 的 inputs/selects 只有 `name`、沒有 `id`，但結果寫成 `<output ... for="cost-form" aria-live="polite">`；第二組在 `src/pages/tools.astro:58-72` 同樣是 `for="length-form"` — `for` 的語意是列出參與計算的控制項 ID，現在無法建立關聯，且空的 live region 沒有「成本結果／長度結果」名稱 — 替輸入加穩定 ID、讓 `for` 列出那些 ID，並替兩個 output 加 `aria-labelledby` 或明確 `aria-label`。

檢查通過：57/57 頁各有且只有一個 H1，沒有標題跨級；57/57 有 `header`、`main`、`footer`、具名稱的 nav 與 skip link；所有頁面 `lang="zh-Hant-TW"`；成品沒有 `<img>`，因此沒有漏 alt；`tools.astro` 的 15 個 input/select 全部被包在 15 個 label 中；未找到「點此／按此／這裡」式空泛連結。`details/summary` 都有可見 summary；按鈕 44px、選單約 44px、篩選 chip 40.8px，均通過 WCAG 2.2 的 24px 最低目標尺寸。

文字／背景對比實算（全部通過一般文字 4.5:1）：亮色 `text/bg 14.98`、`text/surface 16.09`、`muted/bg 5.62`、`muted/surface 6.04`、`muted/soft 5.39`、`accent-strong/bg 8.19`、`accent-strong/surface 8.80`、`accent/surface 6.36`、`on-accent/accent 6.36`、四種 badge 5.26–6.04；暗色對應值 6.69–15.99，暗色 `on-accent/accent` 8.44。

## 2. SEO

本區未發現需列級的問題。57 個 title 與 description 都存在且完全唯一；最長 title 是 `dist/parts/index.html` 的 44 字，最長 description 同頁 95 字，沒有 title >60 或 description >160。56 個可索引頁面全數在 `dist/sitemap-0.xml`，404 未列入；56 個 canonical 都符合實際 GitHub Pages base path 與 trailing-slash URL。所有頁有 10 個 OG 欄位；57 頁共用 `zh-Hant-TW`，單一語系站不需要 hreflang。JSON-LD 全部可 JSON.parse：首頁 WebSite、品牌目錄 ItemList、35 個品牌 Dataset、6 篇指南 Article、活動頁 6 個 Event；`src/components/SearchBox.astro:66-69` 也已把 `?q=` 帶入 Pagefind。`dist/robots.txt` 允許抓取並指向 sitemap；`src/pages/404.astro:6` 有 `noindex`，成品也確實輸出。未發現 canonical、sitemap 或 JSON-LD 語法錯誤。

## 3. Performance

- [P2] 首頁可見時就下載 141,116 bytes 的 Pagefind UI，並非「需要時」才載入 — `src/pages/index.astro:83-88` 把 SearchBox 放在首屏 hero；`src/components/SearchBox.astro:72-80` 的 IntersectionObserver 在可見或距離 300px 時呼叫 `loadSearch`；它立即附加 `dist/pagefind/pagefind-ui.js`（126,634 bytes）與 `pagefind-ui.css`（14,482 bytes） — 手機即使不搜尋也會多下載、解析約 141 KB；真正輸入時還會載入 `pagefind.js` 47,228 bytes、WASM 55,384 bytes及索引塊 — 首屏只保留輕量原生 search input，等 focus／輸入／明確按鈕後才載入 Pagefind；移除首屏 IntersectionObserver 路徑。
- [P3] 最大頁面接近 100 KB 未壓縮，內容全部一次輸出 — `dist/printers/index.html` 80,522 bytes，加共用 CSS 18,961 bytes，共 99,483 bytes；`dist/filaments/index.html` 共 75,983 bytes — 低階手機仍要解析大量重複卡片與節點，品牌新增後會線性成長 — 把印表機與線材品牌各自拆成 detail route，列表只保留決策摘要；設定 HTML/CSS size budget 防止回歸。
- [P3] 單一共用 CSS 每頁粗估有 60%–83% class selector 未命中 — `dist/_astro/Base.5IiTF6-P.css` 18,961 bytes、130 個 class token；逐頁靜態比對只有 17%–40% token 出現在 HTML，但全站僅 7/130 未命中（其中 Pagefind class 是動態產生），所以是「每頁未用」而非大量全站死碼 — 首次造訪小頁仍需下載整包 CSS，但檔案小且可跨頁快取 — 若要再縮首屏，僅拆出表格／工具／比較頁 CSS；不要為了這個粗估引入重型 runtime。可直接刪除或確認 `src/styles/global.css:95` 的 `.hero-actions`（repo 中無使用者）。

成品每頁未壓縮初始 bytes 如下；「總計」= HTML（已含 inline JS）+ 共用 CSS 18,961 bytes，所有頁初始 external JS 都是 0。Pagefind 的條件式資產另見上項。

```text
dist/printers/index.html                           HTML 80522  total 99483
dist/filaments/index.html                          HTML 57022  total 75983
dist/makerspaces/index.html                        HTML 44080  total 63041
dist/buy/index.html                                HTML 41745  total 60706
dist/filaments/compare/index.html                  HTML 41114  total 60075
dist/parts/index.html                              HTML 36988  total 55949
dist/learn/index.html                              HTML 29203  total 48164
dist/filaments/spidermaker/index.html              HTML 24077  total 43038
dist/prices/index.html                             HTML 23160  total 42121
dist/filaments/qts/index.html                      HTML 20565  total 39526
dist/tools/index.html                              HTML 20391  total 39352
dist/filaments/phrozen/index.html                  HTML 20222  total 39183
dist/filaments/botfeeder/index.html                HTML 19735  total 38696
dist/filaments/iwintech/index.html                 HTML 19574  total 38535
dist/filaments/onion3d/index.html                  HTML 19302  total 38263
dist/filaments/colormatrix/index.html              HTML 18809  total 37770
dist/filaments/atom/index.html                     HTML 18799  total 37760
dist/filaments/mastech/index.html                  HTML 18277  total 37238
dist/filaments/dayli/index.html                    HTML 18225  total 37186
dist/updates/index.html                            HTML 17808  total 36769
dist/filaments/pancolour/index.html                HTML 17785  total 36746
dist/filaments/3dpw/index.html                     HTML 17780  total 36741
dist/filaments/ping/index.html                     HTML 17723  total 36684
dist/index.html                                    HTML 17616  total 36577
dist/filaments/polymaker/index.html                HTML 15704  total 34665
dist/filaments/bambu-lab/index.html                HTML 15695  total 34656
dist/filaments/prusament/index.html                HTML 15435  total 34396
dist/filaments/creality/index.html                 HTML 14660  total 33621
dist/filaments/esun/index.html                     HTML 14625  total 33586
dist/filaments/sunlu/index.html                    HTML 14307  total 33268
dist/events/index.html                             HTML 14093  total 33054
dist/filaments/elegoo/index.html                   HTML 13411  total 32372
dist/community/index.html                          HTML 13309  total 32270
dist/about/index.html                              HTML 13190  total 32151
dist/filaments/yinjiang/index.html                 HTML 12973  total 31934
dist/filaments/raise3d/index.html                  HTML 12701  total 31662
dist/filaments/protopasta/index.html               HTML 12604  total 31565
dist/filaments/kexcelled/index.html                HTML 12595  total 31556
dist/guides/humidity-storage/index.html            HTML 12573  total 31534
dist/filaments/jayo/index.html                     HTML 12554  total 31515
dist/guides/getting-started/index.html             HTML 12451  total 31412
dist/filaments/anycubic/index.html                 HTML 12379  total 31340
dist/filaments/colorfabb/index.html                HTML 12304  total 31265
dist/filaments/eryone/index.html                   HTML 12201  total 31162
dist/filaments/overture/index.html                 HTML 12035  total 30996
dist/filaments/flashforge/index.html               HTML 11989  total 30950
dist/filaments/kingroon/index.html                 HTML 11902  total 30863
dist/filaments/geeetech/index.html                 HTML 11831  total 30792
dist/filaments/spectrum/index.html                 HTML 11657  total 30618
dist/filaments/r3d/index.html                      HTML 11433  total 30394
dist/filaments/fiberlogy/index.html                HTML 11281  total 30242
dist/guides/subsidized-courses/index.html          HTML 10796  total 29757
dist/guides/origin-check/index.html                HTML 10753  total 29714
dist/guides/repair-warranty/index.html             HTML 10740  total 29701
dist/guides/cross-border-buying/index.html         HTML 10726  total 29687
dist/guides/index.html                             HTML  8129  total 27090
dist/404.html                                      HTML  6010  total 24971
```

其餘效能檢查通過：初始頁面只有一個 render-blocking stylesheet（18,961 bytes），沒有外部字型、preload 或初始外部 JS；字型採 system stack。最大 inline script 是工具頁約 2.7 KB，最大 JSON-LD 是活動頁約 2.3 KB，沒有大型 inline data。

## 4. zh-TW localization

- [P3] 外部原文中的簡體中文未標註語言 — `src/data/brands.yaml:638` quote：`安徽三绿科技股份有限公司 ... 3D 打印产业园`；`src/data/brands.yaml:1320` title：`3D 打印機搜尋結果`；頁面整體卻是 `lang="zh-Hant-TW"` — 這些應保留原文，不能擅改來源標題／引文，但語音合成可能用錯發音規則，搜尋結果也會混入「打印」 — Source schema 增加可選 `lang`，渲染 quote/title 時輸出 `<span lang="zh-Hans">`；另提供不改寫原文的繁中摘要。
- [P3] 使用者介面混用「噴頭」與「噴嘴」 — `src/pages/parts.astro:11` 分類是 `噴頭與送料`，`src/pages/tools.astro:83-90` 使用「噴頭」，但 `src/data/parts.yaml:41-62` 的兩個項目名稱與說明使用「黃銅噴嘴／硬化鋼噴嘴」 — 使用者跨頁搜尋同一零件時得到兩種詞，且不符合本專案規定的台灣用語「噴頭」 — UI 名稱統一成「噴頭」，來源商品 title／quote 保留賣場原文；需要兼顧搜尋時可寫「噴頭（噴嘴）」一次。
- [P3] 日期顯示有三種格式 — `src/components/SourceList.astro:11` 的 `dateStyle: 'medium'` 產生「2026年12月2日」；`src/pages/prices.astro:42` 的 `toLocaleDateString('zh-TW')` 產生「2026/12/3」；`src/components/NccPanel.astro:32` 直接顯示 `r.approved`，產生「2026-11-24」 — 同頁品牌資料、價格與 NCC 日期格式不同，手機快速掃讀時不一致 — 建立單一 `formatDateTW`，一般 UI 統一 `YYYY/MM/DD` 或 `YYYY年M月D日`；ISO 只保留在 machine-readable attribute/JSON-LD。
- [P3] 半形中文標點只出現在來源原文，未和本站文案區分語言 — `src/data/brands.yaml:1842` quote：`包裝的方式,我們都堅持`；`src/data/part-listings.yaml:46` 外部商品 title 使用 `(10個)` — 直接改字會破壞逐字引文，但現在看起來像本站排版錯誤 — quote/title 保留並標示「來源原文」與 lang；本站自寫的 summary/note 繼續使用全形逗號與括號。

掃描未發現本站自寫文案使用「软件、信息、视频、质量、默认、激活、屏幕、喷头、喷嘴、热床」等簡體詞；「療癒打印所」是頻道正式名稱，「耗材」用於廣義消耗品而非把 filament 全站改稱耗材，均不應強制改名。

## 5. Correctness / data integrity

- [P1] 價格擷取在「舊檔讀取失敗 + 全部來源失敗」時會成功寫出空歷史 — `scripts/fetch-prices.mjs:64-65`：`let history = []; try { history = JSON.parse(...) } catch { /* first run */ }`；每個來源錯誤只在 `:90-93` 記 log，`:95-99` 仍寫入 OUT 並正常結束 — 損壞／截斷的 `prices.json` 配上暫時封鎖會把價格頁清空，workflow/build 仍通過，使用者只看到「尚無通過驗證的價格快照」 — 舊檔存在但 parse 失敗必須 fatal；要求至少一個成功來源，或全失敗時不碰 OUT 並 exit 1；為這兩條路徑加整合測試。
- [P1] 課程抓取只檢查原始資料非空，沒有檢查篩選結果非空 — `scripts/fetch-courses.mjs:47-55` 只在 `rows.length === 0` 時 throw，接著 `kept = ...filter(Boolean)`、`next = sortCourses(unique)`；`:66` 可寫出 `[]` — 上游欄名或關鍵字改變時，`src/pages/learn.astro:42` 會誤稱「目前沒有進行中或即將開課」，而不是「自動匯入失敗」 — 以目前 12 筆或合理下限做 sanity check；零筆時保留舊檔、exit 1，頁面另顯示最後成功匯入日期。
- [P1] NCC 管線可把「匹配規則失效」誤當成「所有品牌都沒有紀錄」 — `scripts/fetch-ncc.mjs:43-54` 計算 `approvals = selectApprovals(...)` 後沒有最低匹配數或每品牌回歸檢查就寫檔；`src/components/NccPanel.astro:37` 對空陣列顯示「NCC 清單中查無此廠牌的紀錄」 — 上游廠牌標籤格式一變，80 筆現有核准可整批消失並被呈現成負面查無結果 — 以目前總數／各品牌 counts 建立下限，匹配突然歸零或大跌時保留舊檔並失敗；將「資料更新異常」與「確實查無」拆成不同狀態。
- [P1] 自動課程卡片沒有把已存在的來源與查證日期呈現給使用者 — `src/data/generated/courses.json:15-19` 每筆都有 `source.url/title/accessed`；但 `src/pages/learn.astro:35-42` 只顯示課程內容及通用官方查詢連結，沒有 `SourceList` 或「資料擷取：日期」 — 費用、時數、日期等事實無法在卡片上追溯，違反「每一事實 URL + title + accessed」規則 — 在每張卡或該自動資料區塊顯示來源標題與 accessed，並明確標成 `verified`。
- [P1] 零件用途與成本工具的若干事實沒有來源 — `src/content.config.ts:236-245` 的 parts schema 讓 `use` 只是字串、只有 tips 強制 sources；`src/pages/parts.astro:38` 直接渲染 `part.data.use`，例如 `src/data/parts.yaml:45` 的噴頭規格相容性主張沒有來源。另 `src/pages/tools.astro:50-51` 主張住宅電價為累進／季節計價、熱床加熱最耗電及平均功率關係，也沒有相鄰 SourceList — 這些會影響採購與報價，且觸犯 repo 的 no source → no claim 規則 — 把 `parts.use` 改成含 evidence+sources 的 Fact；替電價與耗電說明加台電／原廠或量測來源，否則刪除具體主張。
- [P1] 多個 collection 沒有「恰好一個 evidence level」欄位 — `src/content.config.ts:112-149` 的 courses/events、`:194-232` 的 generatedCourses/prices、`:236-264` 的 parts/partListings 都未使用 `Evidence`；活動頁的「核心／相關」只是 relevance，不是 evidence — 即使有 URL/date，讀者仍無法判斷是政府已查證、賣家宣稱或社群回報，直接違反 AGENTS.md 的四級分類規則 — 在 schema 強制 `evidence`；政府資料預設 `verified`、賣家產地原文為 `claim`、價格快照依實際驗證方法明確分類，並由共用元件顯示。
- [P2] 每月 stale audit 只看頂層 `last_verified`，不會檢查價格與來源日期 — `scripts/audit.mjs:127-134` 只有 `if (!entry?.last_verified) continue`；generated prices 使用 `captured_at`，所有 Source 使用 `accessed` — 老價格或單一老來源可永久留在頁面而不進 audit issue；目前掃描確實沒有 `accessed/captured_at/last_verified < 2026-09-01`，但機制無法保證下個月 — 遞迴收集 `accessed`、`captured_at`、`last_verified`，分別設新鮮度門檻並在頁面對超過門檻的資料顯示警告。
- [P2] 每週 workflow 會忽略抓取失敗並部署部分更新，失敗只留在未呈現的 log — `.github/workflows/data-update.yml:29-40` 四個 fetch 都是 `continue-on-error: true`，`:41-58` 照常 build、commit、觸發 deploy；目前 `src/data/generated/price-fetch-log.json:107-108` 已有 `ping-super-pla-1kg / status: failed` — 使用者只看到舊 PING 快照日期，首頁「每週自動更新」沒有告知本週 27/28 成功 — 保留可容忍的單項失敗，但在產物輸出每資料集 last-success/失敗數；全失敗或低於門檻就阻止 commit/deploy，部分失敗則在價格頁顯示資料健康摘要。

檢查通過：目前沒有 2026-09-01 以前的 `accessed`、`captured_at` 或 `last_verified`；27 筆線材價格的 `price/weight*1000` 與 21 筆零件 `price/pack_qty` 計算一致，零件 pack unit 與 spec 抽查一致。`node scripts/check-links.mjs` 通過 57 個 HTML、2,109 個站內資源參照；另查全部 `#fragment` 為 0 個失效。價格、課程、活動、零件與品牌頁都有空狀態，但前三項的自動化失敗仍須和真實「零筆」分流（見上）。

## 6. Maintainability

- [P2] 自動資料 entry script 的破壞性失敗路徑沒有測試 — `tests/scripts/` 只有 `courses/http/ncc/prices/registry` 五個 lib 測試；沒有直接覆蓋 `fetch-prices.mjs` 的 malformed OUT + all-fail、`fetch-courses.mjs` 的 zero-kept、`fetch-ncc.mjs` 的 zero-match，也沒有 `audit.mjs` 測試 — helper 單元測試會過，但最危險的讀檔／寫檔／exit code orchestration 可回歸 — 將 entry main 注入 temp 路徑與 mock fetch，加入上述三個不可覆寫舊檔的整合案例及 audit date traversal 測試。
- [P2] audit fatal error 被刻意轉成成功 exit code — `scripts/audit.mjs:172-177` 的 catch 最後是 `process.exit(0)`；workflow `.github/workflows/data-audit.yml:24-36` 下一步才嘗試讀 `audit-report.md` — parse/crash 時本步顯示綠燈，真正原因可能被後續「找不到報告」掩蓋，也不會更新健檢 issue — fatal exception 用 exit 1；只有「發現死連結／過期資料」可正常 exit 0 並產生完整報告。
- [P3] 日期與「今天」邏輯散落，已造成格式與時區選項不一致 — repo 有 18 個 `toLocaleDateString` 呼叫；`src/pages/events.astro:7`、`index.astro:12-13`、`learn.astro:9-10` 各自建立並清零 today，只有 `index.astro:100` 額外指定 `Asia/Taipei` — 本機與 GitHub runner 時區不同時，午夜附近的活動／課程分組可能不一致，也讓 localization 修正要改很多檔 — 建立 `src/lib/dates.ts`，集中 Taipei today、日期比較與顯示格式並測試跨午夜案例。
- [P3] GitHub Actions 只釘 major tag，未釘 commit SHA — `.github/workflows/ci.yml:14-15` 使用 `actions/checkout@v7`、`actions/setup-node@v7`；deploy/data workflows 同樣使用浮動 major tag — 上游 tag 被移動或供應鏈事件會直接進入具有 Pages／contents write 權限的 job — 將第三方 action 釘到完整 SHA並用註解保留版本；Dependabot/Renovate 管理更新。repo 沒有自訂 secrets，permissions 也已按 workflow 拆分，這部分是好的。
- [P3] 新增資料的主要路徑清楚，但價格來源需要三個同步步驟 — 品牌：編輯 `src/data/brands.yaml` 1 處，若有統編再跑 `data:registry`，動態 route 自動產生（2 步）。既有 parser 的價格來源：編輯 `src/data/price-sources.yaml`、跑 `data:prices` 產生 history、跑 verify（3 步；新 parser 再加 `scripts/lib/prices.mjs` + test）。既有零件類別的 listing：編輯 `src/data/part-listings.yaml`、跑 `tests/parts-data.test.ts`/verify（2 步）；新零件類別另加 `parts.yaml`（3 步） — 手動漏跑 generated data 時 source 已新增但站上不會出現，review 容易誤判完成 — 新增 `data:add/check` 驗證 source id 是否已出現在 generated history，並在 PR CI 對 price-sources 與 generated prices 做關聯完整性檢查。
- [P3] 部署主線沒有執行 Astro type check — `.github/workflows/deploy.yml:33-38` 只跑 unit tests、build、link check；`astro check` 只在 PR 的 `npm run verify` — 直接 push/自動 commit 到 main 若出現 template type error，可能直到 build 行為改變才被看見 — deploy 直接執行 `npm run verify`，避免兩套驗證清單漂移。

依賴風險整體偏低：runtime 只有 `astro` 與 sitemap，Pagefind 是 build-time；`package-lock.json` 配合 `npm ci` 固定實際版本。`package.json` 的 TypeScript 使用 `^5.9.3`，但 lockfile 仍會固定 CI；主要未固定風險是上面的 Actions major tags，而非前端套件數量。

## Top 10（跨區域）

1. [P1] 價格舊檔損壞且來源全失敗時可成功覆寫成空陣列。
2. [P1] 課程原始資料有值但篩選為零時會覆寫成空資料並誤報沒有課程。
3. [P1] NCC 廠牌匹配歸零沒有 guard，會把更新失敗呈現為「查無紀錄」。
4. [P1] courses/events/prices/parts 等 schema 未強制四級 evidence，違反資料規則。
5. [P1] 自動課程卡片與零件用途／成本說明有事實但沒有可見來源日期。
6. [P2] 每週 workflow 忽略四個 fetch 的錯誤並照常部署，站上不呈現失敗健康度。
7. [P2] 全站 focus ring 在亮色背景只有 2.38–2.67:1，未達 3:1。
8. [P2] 43 張表中 42 張沒有 caption／accessible name。
9. [P2] 首頁首屏自動下載 141 KB Pagefind UI，即使使用者不搜尋。
10. [P2] 每月 stale audit 只看 `last_verified`，不會追蹤 `accessed` 或 `captured_at` 老化。
