Read AGENTS.md and docs/SPEC.md fully first. You are implementing milestone 5 (automation). Another agent is editing src/** and tests/** (except tests/scripts/) in parallel — DO NOT edit those. You own: scripts/fetch-courses.mjs, scripts/fetch-prices.mjs, scripts/audit.mjs, scripts/lib/**, tests/scripts/**, .github/workflows/data-*.yml, src/data/price-sources.yaml, src/data/generated/price-fetch-log.json, package.json (scripts + devDeps only), docs/AUTOMATION.md. You may WRITE src/data/generated/courses.json and src/data/generated/prices.json via your scripts.

Local Node is 22.18 (fine for plain node scripts). Use only Node built-ins (fetch, fs) plus at most one small YAML parser dependency (the `yaml` package) — no scraping frameworks. Vitest is already installed; put tests in tests/scripts/ (they run with `npx vitest run tests/scripts`).

## 1. scripts/fetch-courses.mjs
Source: Ministry of Labor open data, 產業人才投資方案課程 (data.gov.tw dataset 59296), CSV at https://apiservice.mol.gov.tw/OdService/download/A17000000J-030190-RVq (UTF-8; header: 訓練單位名稱,縣市別辦訓地,課程代碼,課程名稱,訓練時數,訓練人次,每人訓練費用,開訓日期,結訓日期; dates YYYYMMDD). Also check data.gov.tw dataset 6614 (分署自辦在職訓練) via https://data.gov.tw/api/v2/rest/dataset/6614 to find its download URL; include it if it works and has similar fields (else document why not).
- Classify topic by course name: printing = /3D\s*列印|3D\s*印表|積層製造|FDM|3D\s*打印/ ; modeling = /3D\s*建模|Fusion\s*360|SolidWorks|Blender|Rhino|Tinkercad|3D\s*繪圖|參數化設計/ ; scanning = /3D\s*掃描|逆向工程/. Exclude obvious false positives: /3D\s*室內|室內設計|無人機|動畫|遊戲|AR|VR|元宇宙/ unless the name also matches printing. Make the patterns a tested, exported function.
- Keep courses whose end date >= today (Asia/Taipei). id = `mol-<課程代碼>`; city normalised to the 22 official county names (台→臺 where official: 臺北市, 臺中市, 臺南市, 臺東縣); unknown → '其他'.
- url: find the real public course detail URL pattern on 台灣就業通 / 在職訓練網 (e.g. ojt.wda.gov.tw) for a 課程代碼 — VERIFY by opening one real example (course code 171410 exists in the current CSV). If you cannot verify a detail-URL pattern, use the official search page https://ojt.wda.gov.tw/ and document it.
- source = { url: 'https://data.gov.tw/dataset/59296', title: '產業人才投資方案課程（勞動部勞動力發展署開放資料）', accessed: <today>, publisher: '勞動部勞動力發展署' }.
- Output JSON array sorted by start date to src/data/generated/courses.json with exactly fields: id, name, provider, city, course_code, hours, fee_twd, start (YYYY-MM-DD), end, topic, url, source. Deterministic output (stable order, 2-space JSON) so unchanged data = no git diff. On network failure: exit non-zero and DO NOT overwrite the file.

## 2. scripts/fetch-prices.mjs
- Input src/data/price-sources.yaml: [{id, brand_id, product, material, weight_g, seller, url, method: 'json-ld'|'shopify'}]. Populate it with the product URLs of the 7 price snapshots listed in research/A_filament_brands.md (QTS S71, ATOM S72, ONION3D S12, DAYLI S15, Polymaker momo S21, eSUN iCShop S76, Creality ruten S35) plus up to 8 more 1 kg PLA product pages from Taiwanese official brand stores or major Taiwanese filament retailers that you VERIFY expose a machine-readable price (schema.org JSON-LD Offer with priceCurrency TWD, or a Shopify `/products/<handle>.json`). Brand ids must use the slug of the brand name (lowercase, hyphen): qts, atom, onion3d, dayli, polymaker, esun, creality, spidermaker, bambu-lab, sunlu, elegoo, etc.
- For each source: check robots.txt allows the path (simple parser), wait >= 3 s between requests to the same host, User-Agent `TW3DPInfoBot/1.0 (+https://sleepyshiba94.github.io/taiwan-3d-printing/about/)`, timeout 20 s. Extract price (prefer JSON-LD offers.price/lowPrice with TWD; Shopify variant price matching weight if possible). Sanity check 50 <= price <= 5000 TWD for 1 kg; otherwise reject.
- Append a record to src/data/generated/prices.json ONLY if the price differs from the latest record for that source_id or the latest record is older than 7 days (keeps history small). Record shape exactly: {id: `<source_id>-<YYYYMMDD>`, source_id, brand_id, product, material, weight_g, seller, price_twd, currency: 'TWD', url, captured_at: 'YYYY-MM-DD', method, source: {url, title, accessed}}. Preserve existing records with method 'manual'.
- Write a run log (per source: ok/failed/reason) to src/data/generated/price-fetch-log.json. Never invent or carry forward a price for a failed fetch.
- Many sites block bots (e.g. Cloudflare 403). That's fine: mark failed; do not attempt to bypass protections.

## 3. scripts/audit.mjs
- Parse all src/data/*.yaml and generated JSON; collect every source URL (dedupe). HEAD (fallback GET) each with 15 s timeout, 4 concurrent, polite UA. Classify: ok, redirect, client-error (4xx except 403/429), blocked (403/429), failed (network). 
- Staleness: entries with last_verified older than 180 days.
- Output markdown report to stdout and to `audit-report.md` (gitignored? no — write to a temp path given by --out). Exit 0 always (report, don't fail CI).

## 4. GitHub Actions
- `.github/workflows/data-update.yml`: schedule weekly (Monday 02:00 UTC) + workflow_dispatch. Steps: checkout, setup-node 22, npm ci, node scripts/fetch-courses.mjs, node scripts/fetch-prices.mjs (continue-on-error), then `npm run build` as a validation gate (schema must still pass), then commit & push changes if any (git user github-actions[bot]), message `chore(data): weekly update YYYY-MM-DD`. Needs `permissions: contents: write`. Pushing with GITHUB_TOKEN does NOT trigger other workflows, so after pushing, trigger deployment by calling `gh workflow run deploy.yml` (needs `actions: write`) or by making deploy.yml also `on: workflow_run` — choose the robust option and explain.
- `.github/workflows/data-audit.yml`: monthly + dispatch; runs audit.mjs, then creates or updates ONE open issue titled `資料健檢報告` with the report (use `gh issue` with GITHUB_TOKEN, `issues: write`). Create the label if missing.
- Pin actions to major versions (actions/checkout@v4 etc.).

## 5. Tests (tests/scripts/*.test.mjs)
topic classifier (incl. false positives like 3D室內空間設計, 3D無人機), city normaliser, CSV parsing with quoted fields, date parsing, JSON-LD price extraction from fixture HTML (Offer, AggregateOffer, @graph), Shopify JSON extraction, price sanity checks, robots.txt allow/deny, dedupe/append logic of prices.

## 6. Run for real
Run fetch-courses.mjs and fetch-prices.mjs once and keep the real output. Add npm scripts: "data:courses", "data:prices", "data:audit", "test:scripts". Run `npx vitest run tests/scripts`. Write docs/AUTOMATION.md (zh-TW) explaining each job, schedule, how to add a price source, how to handle failures.
Report: courses found (count by topic), price sources ok/failed with reasons, test results.
