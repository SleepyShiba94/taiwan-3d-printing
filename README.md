# 台灣 3D 列印資訊網

正式網站：https://taiwan-3d-printing.trail-lion1275.workers.dev

台灣 3D 列印入口網站：線材評價與價格、零件採購、疑難排解、課程與自造空間，加上 STLFormosa 模型分享（由原本的 Model Commons 整併而來）。

- 資訊頁：Astro 靜態網站，資料放在版本控制的 YAML，每筆都有來源與查證日期。
- 模型分享：一個 Cloudflare Worker（`worker/`）加 D1 資料庫與 R2 檔案，頁面在 `src/models-app/`。
- 可以只部署資訊頁（GitHub Pages），也可以部署完整網站（Cloudflare 免費方案）。見 [部署指南](docs/DEPLOY.md)。
- 贊助收款碼：見 [支持開發者](docs/SPONSOR.md)。
- 日常更新、匯入評價、備份：見 [內容維護](docs/CONTENT.md)。

## 本機開發

需要 Node.js 22.23.4 以上版本。較舊的版本（例如 22.18）會讓資料庫那組測試失敗；本機可用專案內的 `.tools/node`。

```bash
npm ci
cp .dev.vars.example .dev.vars   # 本機測試登入，只在 localhost 有效
npm start                        # 完整網站：http://localhost:8787
npm run dev                      # 只改資訊頁時使用，較快（沒有會員功能）
npm run test:e2e                 # 另開視窗執行：新手、創作者、管理者的瀏覽器流程測試
```

本機管理者帳號是 `admin@example.test`，從任何要求登入的地方輸入即可。

完整驗證：

```bash
npm run verify
```

這會依序執行 Astro 型別與內容檢查、靜態建置、Pagefind 索引、產物內部連結檢查，以及 Vitest 單元測試。

## 新增或修改資料

結構化資料放在 `src/data/`：

- `brands.yaml`：線材品牌
- `printer-brands.yaml`：印表機品牌、台灣經銷與保固
- `reviews.yaml`：線材評價（來源、條件、摘要、查證用摘錄）
- `troubleshooting.yaml`、`substitutes.yaml`：疑難排解與替代方案
- `vendors.yaml`：購買管道（3D 列印店、五金、電子、工業、美術、跨境）
- `makerspaces.yaml`：自造空間
- `courses.yaml`：人工整理的非政府課程
- `events.yaml`：活動與展覽
- `communities.yaml`：社群
- `price-sources.yaml`：日後自動擷取價格的來源
- `generated/*.json`：自動產生的課程與價格資料，不應手動虛構內容

每個檔案最外層都是清單。資料格式由 `src/content.config.ts` 驗證；欄位缺漏或 Fact 沒有符合規則的來源時，建置會失敗。新增資料後請執行 `npm run verify`。

指南放在 `src/content/guides/`，使用 Markdown 或 MDX。Frontmatter 必須包含 `title`、`description`、`updated` 與至少一筆 `sources`。

## 證據規則

每一項事實都必須附來源 URL、來源標題與查證日期（`accessed: YYYY-MM-DD`），並使用以下一種證據等級：

- `verified`：政府登記、官方申報、認證機構、具名可靠報導，或公司自己的法律／法人揭露已確認。
- `claim`：只由廠商或賣家自己宣稱，網站呈現為「廠商宣稱」。
- `community`：來自具體社群貼文或評論，只呈現為「社群回報」。
- `unknown`：未查到可靠資料；可以使用 `null`，不以猜測補空白。

除 `unknown` 外，Fact 至少要有一筆來源。不要從價格、包裝、相似照片或電商刊登推測所有權與製造地。價格必須保留幣別、賣家、網址與日期，並只稱為價格快照。

## 網址與資產

網址與 base path 由環境變數 `SITE_URL`、`BASE_PATH`、`PUBLIC_MODELS` 決定（`site.config.mjs`）；GitHub Pages 使用 `/taiwan-3d-printing`。資訊頁的站內連結必須用 `src/lib/url.ts` 的 `href()` 產生。

## English

Taiwan 3D Printing Info is a source-first, Traditional Chinese static information hub for Taiwan's FDM community. Every factual entry records an evidence level, source URL, source title, and access date. Unknown information remains explicitly unknown. Run `npm run verify` before submitting changes.
