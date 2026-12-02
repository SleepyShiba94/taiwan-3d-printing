Read AGENTS.md, docs/SPEC.md, and research/A_filament_brands.md, research/B_resources.md, research/C_parts_suppliers.md fully first.

You are implementing milestone 4 (data + UI). Other agents are working in parallel:
- An automation agent owns: scripts/fetch-*.mjs, scripts/audit*.mjs, .github/workflows/data-*.yml, src/data/price-sources.yaml, package.json, tests/scripts/**. DO NOT edit those files.
- A research agent writes research/A2_*.md. Do not edit research/.
You own everything else under src/, tests/ (except tests/scripts/), docs/, README.md.

Local Node is 22.18 but Astro needs >=22.23.4. Run commands via:
  npm.cmd --cache .npm-cache exec --yes --package=node@22.23.4 -- node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" run verify

## A. Schema changes (src/lib/evidence.ts, src/content.config.ts)
1. Source: add optional `quote` (string, max 300 chars) = short verbatim excerpt from the page supporting the claim.
2. brands:
   - replace `segment` with `segment: 'tw-company' | 'international'` (tw-company = brand operated by a Taiwan-registered company, per registry or the company's own legal page).
   - `materials` becomes Fact<string[]>.
   - `tw_channels` items: {name, url, kind: 'official-store' | 'brand-listed-reseller' | 'seller-claimed-agent' | 'retailer' | 'platform', sources: Source[] (min 1)}. 'brand-listed-reseller' ONLY when the brand's own reseller/distributor page lists them.
   - keep company, parent, manufacturing, hq_country Facts. Add optional `notes` (string).
3. printer_brands: replace tw_distributors with `tw_channels` (same item shape as brands.tw_channels) ; keep `service` and `warranty` as Facts; add `official_support_url` (url, optional).
4. vendors: kinds enum add 'repair' and 'dryer' ; add optional `address` (string) and `repair_claim` (string) ; keep evidence/sources.
5. makerspaces: add `access: 'bookable' | 'certification' | 'workshops' | 'restricted'` (bookable = public can book machine time; certification = after training/cert; workshops = only public classes/events; restricted = mainly students/teachers). `fees` optional Fact.
6. courses (curated): kind enum add 'government'; add optional start, end (date), hours (number), fee_twd (number), status ('open' | 'upcoming' | 'ended' | 'cancelled' | 'unknown'), notes (string).
7. events: add `relevance: 'core' | 'related'` and optional `notes`.
8. communities: add `evidence` ('community' | 'claim') — vendor-run channels are 'claim'.
9. generated_courses (DO implement exactly this; the automation agent writes this file):
   {id (string 'mol-<code>'), name, provider, city (cities enum OR '線上' OR '其他'), course_code (string), hours (number), fee_twd (number), start (date), end (date), topic ('printing'|'modeling'|'scanning'), url (url), source: Source}
10. prices (generated, implement exactly):
   {id, source_id, brand_id, product, material, weight_g, seller, price_twd, currency 'TWD', url, captured_at (date), method ('json-ld'|'shopify'|'manual'), source: Source}
   Add a derived display of NT$/kg = price_twd / weight_g * 1000 (rounded) in the UI.
Update tests for the schema.

## B. Data (src/data/*.yaml) — convert the three research reports
- Convert EVERY entity in the reports that has at least one source: 26 brands (A), 13 printer brands (C §1 + B §6.1 merged; note Prusa's official reseller page lists BOTH 3DMart (New Taipei) AND RealFun 睿坊國際有限公司 (Taipei Neihu) — the Tech Lead verified this), ~28 vendors + 6 repair shops (C §2, B §6.2 as vendors with kind 'repair'), 22 makerspaces (B §3), government + other courses (B §1.2, §2 → courses.yaml with correct status relative to today 2026-12-02), 8 events (B §4; TCT Taiwan is `unknown` → omit it from events but mention on page text that we could not verify it), communities (B §5; omit `unknown` Discord entry).
- Seed src/data/generated/prices.json with the 7 price snapshots from report A (method 'manual', captured_at 2026-12-02, source = the product page). For QTS the Tech Lead confirmed NT$499 and NT$399 both appear but the page does not label which is the sale price: record 399 with a note in source title like "頁面同時顯示 NT$499 與 NT$399". Use stable ids.
- Keep evidence levels EXACTLY as in the research, with ONE correction: **QTS manufacturing** — the Tech Lead could not find any "台灣製造/MIT" text on the QTS PLA product page (footer says only "Designed in Taiwan", which is NOT a manufacturing claim). Set QTS manufacturing to `unknown` with a note explaining that, unless research/A2_*.md (if it exists when you get there) provides a verbatim quote.
- For every brand `manufacturing` and `company` fact with evidence 'verified' or 'claim', include `quote` in at least one source if the research provides it; if not, keep the fact but do not invent a quote.
- Summaries: write concise neutral zh-TW summaries in your own words. Never add facts not in the research.
- all last_verified: 2026-12-02.

## C. UI/UX fixes and improvements
1. **BUG: horizontal overflow on mobile (390px)** — hero text, search box and cards are clipped on the right. Find the cause (likely nav, a min-width, long unbreakable text, or grid min sizes) and fix. Add `overflow-wrap:anywhere` for long URLs. Verify no element exceeds viewport width at 360px.
2. Hero headline breaks mid-word ("3D 列 / 印資訊"). Shorten/restructure, e.g. small kicker + H1「台灣 3D 列印資訊網」 + one-line value proposition; use `word-break: keep-all` where appropriate for CJK headings. Reduce hero height on desktop.
3. Light mode must be the default look when the user prefers light; dark via prefers-color-scheme. Ensure both pass AA.
4. Homepage = useful immediately: (a) search, (b) 3 entry cards, (c) "台灣公司線材品牌" mini-list with manufacturing badge, (d) latest price snapshots (top 5, NT$/kg, date), (e) upcoming events (next 3 by date), (f) "近期政府補助 3D 課程" (from generated_courses + curated government courses with future start), (g) data stats: number of brands / sources / last update date.
5. /filaments/: card list with filters: 台灣公司品牌 / 國際品牌; material chips (PLA, PETG, ABS, ASA, TPU, PA, PC, CF); manufacturing evidence (宣稱台灣製造, 有產地資料, 未查到). A plain-language callout: "我們如何判斷產地" linking to /about/#origin.
6. /filaments/[id]/: facts table (公司, 註冊地/統編, 母公司, 製造地, 材料) each with EvidenceBadge; quotes shown in source list; channels grouped by kind with explanation of kinds; price snapshots for that brand; "回報錯誤" link prefilled to GitHub new issue with title `[資料更正] <brand>`.
7. /printers/: per brand card: channels by kind, service & warranty facts, plus a short "送修前檢查" checklist (from B §6.3, cite sources).
8. /buy/: vendors grouped by category with filter chips (列印機, 線材, 零件, 電子, 鋁擠型, 五金/磁鐵, 烘乾, 維修) and city; plus a section "跨境購買須知" summarising C §3–4 (customs NT$2,000 完稅價格, 每半年度第 7 次起不適用, BSMI/NCC) with sources.
9. /makerspaces/: group by region (北部/中部/南部/東部與離島), access badge with plain explanation, address with a Google Maps search link (https://www.google.com/maps/search/?api=1&query=<encoded address>), fees.
10. /learn/: explainer (keep), then 政府課程 (generated + curated government, upcoming first, past ones collapsed), then 其他課程, then "怎麼找最新課程" steps (B §1.3).
11. /events/: upcoming (sorted), then recurring with typical month; relevance badge 核心/相關.
12. Guides (src/content/guides/*.md), 4 guides, each 600–1200 zh-TW characters, grounded ONLY in the research reports with sources in frontmatter:
   - `origin-check` 如何判斷線材品牌的公司與產地（方法與限制）
   - `cross-border-buying` 跨境購買列印機與零件：關稅、商品檢驗與 NCC
   - `subsidized-courses` 產投補助 3D 列印課程：怎麼找、怎麼報名、實付多少
   - `repair-warranty` 送修與保固：授權經銷、店家宣稱與獨立維修的差別
13. /about/: add anchors #evidence, #origin, #prices, #corrections; state that 「宣稱台灣製造」不等於已獨立查證, that we never infer ownership from price/appearance, prices are snapshots.
14. JSON-LD: Event on events, Article on guides, ItemList on directory pages. Each page unique title/description.
15. Accessibility: filters are buttons with aria-pressed, live region announcing result count, visible focus styles.

## D. Done criteria
- `npm run verify` passes (via the Node 22.23.4 command above). Add tests: schema rejects a claim without sources; prices NT$/kg calc; a test that fails if any src/data YAML entry with evidence verified/claim lacks sources (covered by schema) .
- Report: counts per collection, any research items you dropped and why, verify output.
