# 自動化資料更新說明

所有自動化都跑在 GitHub Actions（免費額度內），不需要伺服器或付費 API。

| 工作 | 檔案 | 排程 | 做什麼 |
|---|---|---|---|
| 部署 | `.github/workflows/deploy.yml` | push 到 `main`、手動、或由每週更新觸發 | 單元測試 → 建置（Zod schema 驗證所有資料）→ 站內連結檢查 → 發佈到 GitHub Pages |
| 資料更新 | `.github/workflows/data-update.yml` | 每週一 10:00、每月 1 日 11:00（台北） | 執行 `scripts/update.mjs weekly` 或 `monthly` → 測試與建置 → 有變動就 commit → 觸發部署；每月另建立報告 issue 與還原點 |
| PR 檢查 | `.github/workflows/ci.yml` | 每個 pull request（含 Dependabot） | `npm run verify`（型別檢查、建置、站內連結、測試），不部署 |

**不需要電腦開機，不使用 AI，也不產生費用**（公開 repo 的 GitHub Actions 免費）。排程只在 `main` 分支生效，所以要先把這個版本發佈到 `main`。

## 每週與每月做什麼（`npm run data:weekly`／`data:monthly`）

| 步驟 | 每週 | 每月 | 內容 |
|---|:-:|:-:|---|
| 課程、價格、公司登記、NCC | ✓ | ✓ | 見下方各節 |
| 商店買家評價 | ✓ | ✓ | 讀取 `review-sources.yaml` 列出的商店，最久沒讀的商品優先；`build-reviews.mjs` 用固定規則整理 |
| 實體店 | ✓ | ✓ | 重讀官方門市清單；每月另用最新的 OpenStreetMap、Overture Maps 與財政部營業登記資料，找出新店與消失的店 |
| 官方標誌 | | ✓ | `fetch_logos.py` 讀取官網或 Open Filament Database 的標誌，壓縮、去重、檢查失效；同時找出已失效或被盜用的店家網址並移除。新標誌列在報告裡供抽查，不對的寫進 `src/data/logo-sites.yaml` |
| 線材品牌與產品線 | | ✓ | Open Filament Database 的新品牌與新產品線 |
| 新的說明頁 | | ✓ | 比對官方說明網站的 sitemap，列出新頁面，由人決定要不要寫成疑難排解或替代方案 |
| 引文複查 | | ✓ | 疑難排解與替代方案的每一句引文是否還在原頁面 |
| 連結與過期資料 | | ✓ | 失效連結、店家網站、公司停業、超過 180 天未查證 |

- **自動上線：** 價格、課程、登記、官方門市、開放資料庫，以及有來源的買家評價。
- **只列入報告、等人處理：** 新的疑難排解與替代方案、引文消失、失效連結、可能停業的店、低星評價的改寫。
- **異常檢查：** 每個步驟分開執行。失敗，或資料一次少掉 15% 以上，就還原那一項並保留舊資料，其他項目照常更新，最後這次執行會顯示紅色。
- **去重：** 評價用不可還原的代碼判斷同一位買家與同一產品；店家用名稱、距離與地址。
- **更新紀錄：** `src/data/generated/history.json`，顯示在網站的「最近更新」。
- **報告：** 本機在 `.cache/update-report.md`；GitHub 在 issue「資料更新報告」。

### 還原

所有資料都在 git。每月會打一個標籤 `data-YYYY-MM`。

```bash
git log --oneline -- src/data/generated          # 看歷次更新
git checkout data-2027-01 -- src/data/generated  # 回到某個月的資料
git revert <commit>                              # 或只取消某一次更新
```

會員、模型與留言不在 git 裡，用 `npm run backup` 備份（見 `DEPLOY.md`）。

### 在自己的電腦執行

`npm run data:weekly` 直接可用。每月的地圖步驟需要 Python 套件：`python -m pip install osmium shapely duckdb pillow pyyaml`，並會下載約 340 MB 的台灣地圖檔到 `.cache`。沒有安裝時，只有這一步失敗，店家資料會保留。

### 人工加入資料

- 評價（淘寶、蝦皮、PTT、Reddit 等）：`npm run reviews:import`，見 `CONTENT.md`。
- 店家：在 `src/data/stores.yaml` 加一筆（店名、類型、地址、來源），再執行 `npm run data:stores`。
- 新的評價商店：在 `src/data/review-sources.yaml` 加一筆。只加 robots.txt 允許、公開提供評論的商店。

## 政府課程（`npm run data:courses`）

- 來源：勞動部勞動力發展署開放資料
  - [產業人才投資方案課程](https://data.gov.tw/dataset/59296)（CSV，每月更新）
  - [分署自辦在職訓練課程](https://data.gov.tw/dataset/6614)（JSON）
- 依課程名稱分類為 `printing`（3D 列印／積層製造）、`modeling`（3D 建模／CAD）、`scanning`（3D 掃描），並排除「3D 室內設計」「無人機」「BIM」「光固化」等不相關課程。規則在 `scripts/lib/courses.mjs`，有單元測試。
- 只保留結訓日 ≥ 今天的課程。輸出 `src/data/generated/courses.json`。
- 政府課程的明細頁網址是每次產生的雜湊值，無法穩定連結，因此課程連到官方查詢頁，並顯示課程代碼方便查詢。
- 下載失敗時腳本以非 0 結束，**不會覆寫**既有資料。

## 價格快照（`npm run data:prices`）

- 只抓 `src/data/price-sources.yaml` 列出的商品頁。每筆需指定 `method`：
  - `json-ld`：頁面內 schema.org Product/Offer（多規格時用 `variant` 指定規格名稱）
  - `shopify`：Shopify 商品 `.json`（填 `data_url`）
  - `woocommerce`：WooCommerce Store API（填 `data_url`）
  - `html-pattern`：穩定的價格元素，`pattern` 為含一個擷取群組的正規表示式
- 禮貌抓取：先讀 robots.txt、同一主機間隔 ≥ 3 秒、20 秒逾時、User-Agent `TW3DPInfoBot/1.0`。遇到 403／防機器人機制就記錄失敗，**不嘗試繞過**。
- 合理性檢查：每公斤 NT$50–5,000 之外的價格一律拒收；多規格價格不一致時要求設定 `variant`，不猜。
- 價格與上一筆相同且未滿 7 天時不新增紀錄，歷史保持精簡。失敗的來源**不會**沿用舊價格；網站顯示的是每筆的擷取日期。
- 每次執行結果寫在 `src/data/generated/price-fetch-log.json`。

### 新增價格來源

1. 確認商品是 1 kg（或明確重量）的單一規格，且頁面有機器可讀的價格（用瀏覽器檢視原始碼搜尋 `application/ld+json`，或在網址後加 `.json` 測試 Shopify）。
2. 在 `price-sources.yaml` 新增一筆，`brand_id` 必須對應 `brands.yaml` 的 id。
3. 本機執行 `npm run data:prices` 確認結果為 `ok`，再執行 `npm run verify`。

## 資料健檢（`npm run data:audit -- --out report.md`）

- 收集所有資料檔裡的 `url`／`website` 欄位，HEAD（必要時 GET）檢查，4 個並行、15 秒逾時。
- 對資料中所有 8 碼統一編號呼叫經濟部商工行政資料開放平臺 API（GET；HEAD 會回 406），狀態不是「核准設立」或公司名稱與資料不符時列為異常。
- 403／429 列為「拒絕自動存取」：不代表連結失效，需人工開啟確認。
- 報告只提醒、不讓 CI 失敗。處理方式：開啟來源 → 更新或移除資料 → 把 `last_verified` 改成重新查證的日期。

## 本機開發注意

Astro 7 需要 Node.js ≥ 22.23.4。若系統 Node 較舊，可用臨時版本執行：

```powershell
npm.cmd --cache .npm-cache exec --yes --package=node@22.23.4 -- node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" run verify
```

資料腳本本身只用 Node 內建功能，Node 22 任一版本都能執行。

## 新增價格來源的條件

商品頁必須明確寫出線材淨重（例如 1kg）。只有運送重量（如 Shopify `grams`）時不加入，避免用推測的重量換算每公斤價格。

## 政府登記資料（`npm run data:registry`）

- 對 `brands.yaml` 的 `company.value.registry_id`，以及 `vendors.yaml`／`printer-brands.yaml` 的選填 `registry_id`（8 碼統一編號）逐一查詢。
- 來源：經濟部商工行政資料開放平臺（公司基本資料、董監事資料）、[陸資來臺投資事業名錄](https://data.gov.tw/dataset/18431)、[僑外資、陸資來臺投資國內事業清冊](https://data.gov.tw/dataset/7075)、[登記工廠名錄](https://data.gov.tw/dataset/6569)（ZIP，約 10 萬筆）。data.gov.tw 的下載網址會隨每次更新改變，腳本每次先查 dataset API 取得最新網址。
- **隱私**：董監事只保留由法人指派者（法人名稱、職稱、持股），不儲存任何個人姓名；工廠資料不保留負責人姓名。
- 地址比對保留巷、弄、之號，避免把隔壁門牌誤判為同址。
- **已知限制**：登記工廠名錄（ida.gov.tw）與陸資來臺投資事業名錄（moea.gov.tw）會對 GitHub Actions 的海外 IP 回應 403（2026-12-02 測得；台灣網路正常，任何 User-Agent 皆可）。本站不規避封鎖：無法下載的名錄保留上次的比對結果與其原本的比對日期（`datasets.<名錄>.accessed`，頁面來源會顯示該日期），公司登記與董監事資料照常每週更新。要更新這些名錄，請在台灣網路環境本機執行 `npm run data:registry` 後 commit（建議每季一次）。用 `REGISTRY_SKIP_LISTS=1` 可測試此路徑。
- 輸出 `src/data/generated/registry.json`，建置時以 Zod 驗證；任何資料集下載失敗或筆數異常偏少時以非 0 結束，不覆寫既有檔案。

## Dependabot

`.github/dependabot.yml` 每月開一次合併的 npm 與 GitHub Actions 更新 PR，由 `ci.yml` 自動檢查。檢查通過再合併。

## NCC 審驗合格型號（`npm run data:ncc`）

- 來源：[電信設備審驗合格清單](https://data.gov.tw/dataset/5996)（國家通訊傳播委員會，約 11 萬筆，CSV 約 22 MB）。每次先查 dataset API 取得最新下載網址。
- 以 `printer-brands.yaml` 的 `ncc_brands`（NCC 清單上的廠牌寫法）**完全比對**廠牌欄，不做模糊比對，避免把公司名稱含「創想」的手機商誤配。新增品牌或發現新寫法時，在 `ncc_brands` 補上即可。
- 輸出 `src/data/generated/ncc.json`：型號、設備名稱、申請廠商、製造廠商（未填報則為 null）、審驗日期、認證號碼、是否有效。印表機頁的「NCC 審驗合格型號」區塊由此產生。
- 解讀限制寫在頁面上：申請廠商不等於製造商或授權通路；製造廠商多數未填；只涵蓋具無線功能的型號。
- 下載失敗時保留上一份檔案（不改日期），只在完全沒有舊檔時以非 0 結束。

## Updates feed (V1.2)
`/updates/` and `/feed.xml` are generated at build time from data already in the repo (`src/lib/updates.ts`):
price snapshots that changed, first snapshot of a new source, NCC approvals dated within 180 days, and community reports.
Because the weekly data-update workflow commits new data and triggers a deploy, the feed refreshes with no extra job.

## Parts listings (V1.2)
`src/data/part-listings.yaml` holds manual, dated snapshots (no weekly fetch: most parts shops lack machine-readable
single-variant prices). The monthly audit link-checks their URLs. To refresh, update prices/dates and run
`node scripts/dev/verify-part-listings.mjs <file>` on a research file with `price_quote`/`qty_quote`/`origin_quote`.

## Price fetch politeness
`fetch-prices.mjs` waits `PRICE_HOST_GAP_MS` (default 8000 ms) between requests to the same host; several sources
share a Shopify store that answers bursts with HTTP 429.

## Write guards (V1.3)
`scripts/lib/guards.mjs` protects generated data from broken runs:
- An existing generated JSON that cannot be parsed is fatal (it is never silently replaced by an empty list).
- `data:prices`: failed sources never change history; the fetch log is always written (so `/prices/` shows the real
  success count), and the job exits 1 if every source failed.
- `data:courses`: zero relevant courses while a previously listed course is still running or upcoming keeps the previous
  file and exits 1 (zero after all previous courses ended is allowed).
- `data:ncc`: matched approvals for still-configured brands dropping more than 20% keeps the previous file and exits 1.
  For an intended narrowing of brand labels run with `NCC_ALLOW_DROP=1`.
`scripts/update.mjs` runs every dataset separately and restores its files on failure; the workflow ends red when any step failed.

`data:audit` now also lists `src/data/part-listings.yaml` entries whose `captured_at` is older than 120 days
(`--snapshot-stale-days`), and exits 1 if the audit itself crashes. The deploy workflow runs `npm run verify`.
