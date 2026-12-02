# 台灣 3D 列印資訊網

一個以來源、證據等級與查證日期為核心的台灣 FDM 3D 列印靜態資訊站。網站使用 Astro、TypeScript、純 CSS 與少量原生 JavaScript，部署目標是 GitHub Pages。

## 本機開發

需要 Node.js 22.23.4 以上版本（Astro 7 的最低版本要求）。

```bash
npm ci
npm run dev
```

完整驗證：

```bash
npm run verify
```

這會依序執行 Astro 型別與內容檢查、靜態建置、Pagefind 索引、產物內部連結檢查，以及 Vitest 單元測試。

## 新增或修改資料

結構化資料放在 `src/data/`：

- `brands.yaml`：線材品牌
- `printer-brands.yaml`：印表機品牌、台灣經銷與保固
- `vendors.yaml`：線材、零件與設備供應商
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

站台部署在 `/taiwan-3d-printing` base path。Astro 元件中的站內連結與公開資產必須透過 `src/lib/url.ts` 的 `href()` 產生，避免本機可用但 GitHub Pages 失效。

## English

Taiwan 3D Printing Info is a source-first, Traditional Chinese static information hub for Taiwan's FDM community. Every factual entry records an evidence level, source URL, source title, and access date. Unknown information remains explicitly unknown. Run `npm run verify` before submitting changes.
