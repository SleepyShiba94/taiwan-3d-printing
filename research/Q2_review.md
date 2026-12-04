# Q2 review — uncommitted V1.3 changes (2026-12-04)

Scope: `git diff` + untracked files (research/logs, research/prompts ignored). Read-only review; nothing else edited.
Method: read every hunk; fetched each cited guide source with the project UA after checking robots.txt (CWA,
wiki.bambulab.com, NCL and WDA serve no robots rules; Prusa allows /article/, one request; Wisedry allows the path);
rendered dist/ pages in headless Chrome with mobile emulation (360 px, 1280 px) through CDP; ran `npx vitest run`
(14 files, 88 tests pass) and `node scripts/check-links.mjs` (passed, 2109 refs). `astro check` could not run locally
(Astro requires Node >= 22.23.4, this machine has 22.18.0), so TypeScript was checked only by reading the code.

## BLOCKER

- [BLOCKER] Guide credits Prusa with a claim the Prusa page does not make — `src/content/guides/humidity-storage.md:60`
  「Prusa 也說明，乾燥盒本身不會把已受潮的線材烘乾，只能維持乾燥。」 — The Prusa article (fetched 2026-12-04) says
  nothing like this. Its "Filament dryer" section says the opposite: "There are specialized boxes that will not only keep
  filaments dry but also actively remove the moisture from filaments." This breaks AGENTS rule 4 (no fabrication). —
  Delete the sentence. If you want the "storage ≠ drying" point, make it unattributed and base it on the Bambu sentence
  already cited ("Store it immediately in a sealed container … with enough effective desiccant"), or drop it.

- [BLOCKER] Subsidy facts cite a page that is now an appeal decision — `src/content/guides/getting-started.md:14-17,38`
  (source `https://www.wda.gov.tw/News_Content.aspx?n=98&s=19169&sms=10349`, titled 「產投方案報名及補助說明」) —
  Fetched today, that URL is 訴願決定書「提升勞工自主學習計畫事件(115009)」 (og:title). It contains no 80% / 全額 /
  先繳後補 wording, so line 38 「一般補助八成訓練費用，特定對象可全額補助，通常要先繳費、結訓後再申請補助」 has no
  supporting source on the page. The 桃竹苗分署 page that learn.astro uses
  (`https://thmr.wda.gov.tw/cp.aspx?n=49A77CB49899654B&s=47D3FD72B386BCA5`) does state 「補助每一學員百分之八十訓練費用」
  and 「…補助全額」. — Cite the thmr page. Re-source or soften 「結訓後再申請」 (I found it on neither page). The same dead
  citation already exists in `src/content/guides/subsidized-courses.md:10` and `src/pages/learn.astro:28` (findSources).
  Those predate this change but should be fixed with it.

- [BLOCKER] The open mobile menu breaks the header and the nav covers the new search form — `src/layouts/Base.astro:69` +
  `src/styles/global.css:74` (`.mobile-menu[open] nav { position: absolute; inset: 4.25rem 0 auto; }`) — The form is
  in normal flow inside `<details class="mobile-menu">`, which is a flex item of `.header-inner`. At 360 px, opening the
  menu widens the details to fit the form. The brand is squeezed to 3-4 lines (「台灣 / 3D 列 / 印資…」) and the
  brand-mark gets clipped. The nav is still absolutely positioned at 4.25 rem, so it draws over the search input and
  the 搜尋 button (screenshot taken with CDP at 360×800). — Move the form inside the absolutely positioned panel
  (wrap form + nav in one `<div class="mobile-panel">` and give that div the absolute rule). Or position the form the
  same way and offset the nav.

## SHOULD

- [SHOULD] Unsourced inference presented as a conclusion — `humidity-storage.md:30` 「換句話說，台灣沒有一個「可以把線材放在
  外面」的乾季，全年都值得密封保存。」 — The CWA data shows the lowest monthly means (Taipei Jul 70.7%, Kaohsiung
  Dec/Jan 71.6%). No cited source says which humidity is safe for open storage. — State only the data, e.g.
  「即使最乾的月份，月平均仍約 70% 以上」. Leave the storage advice to the Bambu/Prusa sentences in the next section.
- [SHOULD] Homepage manufacturing badges no longer show a source on the page — `src/pages/index.astro:112` — The list
  now prints 「製造地：台灣」 with a bare 廠商宣稱 / 已查證 badge. The removed `EvidenceBadge` used to expand to the
  sources. The sources are now one click away (line 114), which falls short of "source cited on the page". — Keep
  `<EvidenceBadge … />` (it is compact now), or drop the country value from the homepage and keep just the brand link.
- [SHOULD] The all-fail price guard makes `/prices/` state an out-of-date "last run" — `scripts/fetch-prices.mjs:98-100`
  + `src/pages/prices.astro:49` — Failed sources never touched history even before this change, so the new guard only
  stops the log from being written. After weeks of total failure, the page still says 「最近一次自動擷取：2026/12/3，
  27／27 個來源成功」, and every row says 「2026/12/3 再次確認，價格未變」. — Keep refusing to touch `prices.json`, but
  always write `price-fetch-log.json` (the page then shows honest 「擷取失敗，顯示上次成功的快照」 notes). Or relabel the
  line as 「最近一次成功擷取」.
- [SHOULD] The course guard blocks a legitimate empty result — `scripts/fetch-courses.mjs:62` `assertPlausibleCount('courses',
  prev.length, next.length)` — `toCourse` drops ended courses (`scripts/lib/courses.mjs:105`), so a seasonal gap with
  zero 3D courses (e.g. between 產投 half-year rounds) is a real state. With the guard, the job fails every week and
  the ended courses stay in courses.json. The raw-row check at line 49 already catches broken downloads. — Allow
  `next.length === 0` when every previous course has `end < today`. Or base the plausibility check on raw row counts
  and the presence of required columns.
- [SHOULD] The NCC 20% guard has no escape hatch for config changes — `scripts/fetch-ncc.mjs:47` — Removing or narrowing a
  brand's `ncc_brands` in printer-brands.yaml is a legitimate drop. If it exceeds 20%, the job refuses forever and
  keeps the removed brand's rows. — Before comparing, filter `previous.approvals` to the brand_ids still in `labels`.
  Optionally also allow an override env var (e.g. `ALLOW_DROP=1`) for manual runs.
- [SHOULD] Guard trips are silent — `.github/workflows/data-update.yml:31,34,40` keep `continue-on-error: true`. A
  failed step does not fail the run or notify anyone, so "keeping previous data" can go on for months unseen.
  `docs/AUTOMATION.md` says "the failed step shows red in Actions", which is true only if someone opens the run. —
  Add a final step that fails, or writes `$GITHUB_STEP_SUMMARY` / opens an issue, when any fetch step's
  `steps.<id>.outcome == 'failure'`. Mention this in AUTOMATION.md.
- [SHOULD] The lazy search swaps out the input the user is typing in — `src/components/SearchBox.astro:51,73` —
  On first focus/keydown the placeholder input is destroyed (`replaceChildren`) and the Pagefind input is focused from
  script after an async load. In headless Chrome the typed text carries over correctly ('乾燥' → 5 results). On iOS
  Safari, though, focus set from script after an await usually does not reopen the keyboard, so the keyboard can
  close mid-typing. Screen readers also lose their place. Not verified on a device. — Preload Pagefind on
  `pointerdown`/`focus` but keep the user's input. Or start loading on idle/IntersectionObserver as before and keep
  the placeholder only until it is ready. At minimum, test on iOS Safari and Android Chrome.

## NIT

- [NIT] The CWA citation points at the selector page, not the data — `humidity-storage.md:6-7`, `getting-started.md:6-7` —
  `monthlymean.html` shows nothing until a reader picks 「相對濕度」. The table is `…/MonthlyMean/MOD/Taiwan_rh.html`, and
  the page title is just 「氣候月平均」. — Cite the table URL, or add 「選擇『相對濕度』」 to the title or a note.
- [NIT] Frequency claim without a source — `humidity-storage.md:24` 「很多時候不是機器壞了，而是線材吸了水」 — use 「可能是」.
- [NIT] Unsourced generalisations in the beginner guide — `getting-started.md:33` (「有的要先上認證課程，有的只在活動時開放」) and
  `:38` (「產投有 3D 列印與建模相關班別」). They lean on internal pages. Either phrase them as pointers (「本站自造空間列表標示
  了各地開放方式」) or cite one example.
- [NIT] Mixed terms — `humidity-storage.md` uses both 濕度 (title, :24, :32) and 溼度 (:3, :28). `getting-started.md:32` uses
  「FDM 列印機」 while the rest of the site says 印表機. 「線盤」(:53) vs 「捲盤」 in parts.yaml. Ranges use 「～」 in the guide
  but 「–」 in the tools table. 「TDS」(:51) is not explained for beginners (「技術資料表（TDS）」).
- [NIT] `・` (U+30FB, Japanese katakana middle dot) as a separator — `src/pages/printers.astro:20` 「…</a>・<a href="#repair-checklist">」.
  Use 「、」 or Taiwan's 「·」.
- [NIT] Three unlabeled search landmarks on the homepage (menu form, Pagefind form, footer form; counted in the DOM) —
  `Base.astro:69,85`. Add `aria-label="站內搜尋（選單）"` / `「（頁尾）」`.
- [NIT] 「來源 ▾」 shown when there are no sources — `src/components/EvidenceBadge.astro:22`. For note-only facts (e.g. every
  printer's 維修服務/保固), expanding shows the note plus 「目前沒有可引用的可靠來源」. Label it 「說明 ▾」 when `sources.length === 0`.
- [NIT] Unused import `pricePerKg` — `src/pages/index.astro:7` (astro check hint).
- [NIT] `parts.yaml:415` names the humidity guide in plain text. A YAML string cannot link, so either render a link in
  parts.astro for `desiccant` or drop the parenthetical.
- [NIT] Audit comment says "quarterly" but the default is 120 days — `scripts/audit.mjs:21-22`.
- [NIT] Feed GUID churn: already-published `price-new-<source>` items become `price-new-<date>` — `src/lib/updates.ts:496`.
  Feed readers will show them once more as new items. Acceptable once; mention it in PROGRESS.md.
- [NIT] Outside the diff, but the new guide links to it: `src/lib/materials.ts:36` marks PETG enclosure 'optional'. The Bambu
  material table (fetched today) now says "For PETG and PETG-CF/GF, an enclosed printer is recommended".

## Checks that passed

- CWA numbers: all 8 annual means, the Hsinchu period (1992～2020) and the monthly max/min for Taipei (Feb 78.0 / Jul 70.7)
  and Kaohsiung (Aug 79.9 / Dec & Jan 71.6) match Taiwan_rh.html exactly. The 74–81% range covers every lowland station listed.
- Bambu dry-filament page supports guide :36, :38 (hygroscopic list), :42-47 (when to dry), :51 (PLA Basic oven 50°C 8H; PETG 60–65°C 8H)
  and :59. These values match `src/lib/materials.ts:34,36`. The material table supports getting-started :52 (PLA "Not Required"
  hardened nozzle; "Open-frame or enclosed printer").
- Prusa page supports :38 (PLA vs polyamide; PP/PVA/BVOH), :51 (PLA 45°C 6 h, PETG 55°C 6 h), :53 (do not exceed / overdrying /
  spool must not fall apart) and :60 first sentence (closed box + desiccant, prioritise hygroscopic, vacuum bag + desiccant).
- Wisedry supports :62 (keep paper/fabric sachets intact). NCL supports getting-started :32 (3 FDM, 1 public, bring model file).
- Compact table cards (prices, parts, filament price history) and the float-label cards (NCC, tools material table) render
  without overflow at 360 px. The homepage task grid, brand list and update list fit at 360 px and 1280 px. No horizontal scroll.
- No duplicate ids (menu-q / footer-q / random SearchBox id; checked in the DOM). `?q=PETG` opens with results; text typed before
  load is carried into Pagefind. Table accessible names reference existing ids. Focus colour #a14a00 reaches ≈5.6:1 on --bg.
- `fmtDate` handles UTC-midnight content dates correctly in Asia/Taipei. `readPrevious` correctly separates "missing" from "corrupt".
  The audit stale check works for part listings (ids present). The `updates.ts` grouping logic and its test are correct.
- Guide links (`../../tools/#materials`, `../../parts/#desiccant`, `#cost`, sibling guides) resolve in dist/. The link checker passes.
