# 進度追蹤 / Progress

Tech Lead: Claude · Implementation agent: Codex CLI (gpt-5.6-sol) · Started 2026-12-02

| # | Milestone | Owner | Status |
|---|---|---|---|
| 0 | Environment check (Codex, gh, Node 22) | Claude | ✅ done |
| 1 | Research: user needs, competitors, gaps | Claude | ✅ done (see docs/SPEC.md §1) |
| 1a | Research: filament brands & origins (26 brands) | Codex | ✅ done — Tech Lead spot-check 9/10 confirmed; QTS origin claim downgraded |
| 1b | Research: courses, makerspaces, events, communities, repair | Codex | ✅ done |
| 1c | Research: distributors, parts vendors, regulations | Codex | ✅ done — fix: Prusa also lists RealFun |
| 1d | Research round 2: more Taiwanese brands (research/A2_more_tw_brands.md) | Codex, verified by Claude | ✅ done — 9 brands merged (35 total) |
| 2 | Architecture & spec | Claude | ✅ done (docs/SPEC.md) |
| 3 | Scaffold site, schemas, layouts, pages | Codex | ✅ done |
| 4 | Convert research → validated YAML data | Claude (Codex quota out) | ✅ done — 26 brands, 12 printer brands, 28 vendors, 21 makerspaces, 17 courses, 7 events, 10 communities |
| 4b | UI/UX polish, homepage, 4 guides (research/prompts/U1_ui_guides.md) | Codex, reviewed by Claude | ✅ done |
| 5 | Automation: courses API, price fetcher, audit + registry check | Claude | ✅ done (12 gov courses, 5/5 prices live) |
| 6 | Tests, a11y/SEO/Lighthouse review | Codex + Claude | ✅ done (V1.0) |
| 7 | Deploy to GitHub Pages | Claude | ✅ done — V1.0 live |

## V1.1 (2026-12-02) — data depth

Independent review of V1.0 found: thin price data (5 snapshots), no ownership/capital data beyond self-declared company
names, zero community reports, printers had no product-level facts, `javascript:` URLs passed the schema, no CSP,
no og:image, no PR CI, and outdated SUNLU/JAYO/Creality ownership.

| # | Item | Owner | Status |
|---|---|---|---|
| 1.1 | Government registry enrichment for every Taiwan company (GCIS company + legal-entity directors with share %, 陸資名錄, 僑外資清冊, 登記工廠 incl. same-address factories) — `scripts/fetch-registry.mjs`, weekly | Claude | ✅ |
| 1.2 | `/filaments/compare/` — one table: company, ownership, PRC/foreign records, factories, origin evidence, PLA NT$/kg | Claude | ✅ |
| 1.3 | Ownership/origin research R3 (Codex, partial) → every quote machine-matched against the downloaded source; SUNLU/JAYO (SZSE filing), Creality (HKEX prospectus), Bambu HQ, Polymaker SDS, Overture merged | Codex + Claude | ✅ |
| 1.4 | Community reports R5 (Codex) → 8 re-checked items; brand pages show 社群使用經驗 + PTT/YouTube search links (no PTT scraping: robots disallows AI agents) | Codex + Claude | ✅ |
| 1.5 | Prices 5 → 16 weekly sources, 11 brands; `/prices/` grouped by material | Claude | ✅ |
| 1.6 | NCC approvals per printer model (applicant + manufacturer), weekly — `scripts/fetch-ncc.mjs` | Claude | ✅ |
| 1.7 | Security/SEO/maintenance: http(s)-only URLs, CSP + referrer meta, og:image, Dependabot (TS majors ignored), PR CI, retrying fetch, per-dataset fallback for CI-blocked gov hosts | Claude | ✅ |
| 1.8 | R3b (13 more brands' ownership/origin) and R5b (more community reports) | Codex + Claude | ✅ merged after machine quote check |

## V1.2 (2026-12-02 → 12-03) — practical value

Review from the point of view of beginners, hobbyists, designers and experienced makers: the site answered "who makes
this filament" well but not everyday questions — what will this print cost, how much filament is left, what temperature /
drying does this material need, where do I buy inserts/magnets/nozzles and what is a fair unit price, and what changed
since my last visit. V1.2 adds those without new dependencies or running costs.

| # | Item | Owner | Status |
|---|---|---|---|
| 2.1 | `/tools/`: print-cost calculator (default NT$/kg = median of our dated snapshots per material; user's own NT$/kWh — Taipower tariff page unreadable to bots, so no unsourced rates), weight↔length converter (Prusament SDS/TDS densities), material temperature/drying table (Bambu Lab wiki, labelled as that maker's advice). Client-side, unit-tested | Claude | ✅ |
| 2.2 | `/updates/` + Atom feed `/feed.xml` (price changes, new price sources, NCC approvals in the last 180 days, new community reports, upcoming events); feed advertised site-wide | Claude | ✅ |
| 2.3 | `/parts/`: 12 common parts/consumables, 21 dated Taiwan listings with per-unit prices, seller-stated origin only (廠商宣稱), sourced buying tips | Codex R7 + Claude | ✅ |
| 2.4 | Prices 16 → 27 weekly sources (R6, re-extracted with production extractors + weight text matched); per-host politeness delay in fetcher | Codex R6 + Claude | ✅ |
| 2.5 | Navigation: 工具, 零件耗材 added; 零件採購 renamed 店家目錄 (/buy/) and cross-linked with /parts/; footer links to 最近更新 and RSS | Claude | ✅ |

## V1.3 (2026-12-04) — critical audit, usability and data safety

Audit from the point of view of Taiwanese FDM users (mobile screenshots of every page type, live Lighthouse, zh-TW web
search for competitors and common questions) plus a Codex code audit (research/Q1_code_audit.md, every finding re-checked).
Competitors in zh-TW are mostly vendor blogs (JLC3DP, Zelpio), ranking sites and mainland content; none offers dated,
sourced Taiwan data, so the site's niche holds. The gaps were usability, not more data: a homepage that hid V1.2's
tools under a long brand list, very long mobile tables, no beginner entry point, and automation that could silently
blank pages after a broken upstream run.

| # | Item | Owner | Status |
|---|---|---|---|
| 3.1 | Homepage rebuilt around tasks (8 entry cards with live counts), recent updates, compact Taiwan-brand list; beginner links | Claude | ✅ |
| 3.2 | Mobile tables: compact two-column cards for prices / parts / price history (~40% shorter); labels no longer overlap or orphan "／個"; CJK headings stop leaving one-character lines | Claude | ✅ |
| 3.3 | Evidence badge without sources is a plain badge (no empty "＋" panel); printers page collapses all-unknown service/warranty, adds brand jump nav | Claude | ✅ |
| 3.4 | Guides: 台灣濕度下的線材保存與乾燥 (CWA 1991–2020 humidity table, Bambu Lab + Prusa drying/storage pages) and 新手入門 (try → learn → buy → filament → storage path through existing data); pinned first | Claude | ✅ |
| 3.5 | Search: `/?q=` works (as JSON-LD SearchAction promised), search forms in mobile menu and footer, Pagefind (~140 KB) loads only on interaction | Claude | ✅ |
| 3.6 | Data safety: corrupt generated JSON is fatal instead of silently reset; all-sources-failed price runs, zero-course runs and >20% NCC drops keep previous data and fail the job; audit exits 1 on crash; deploy runs full `verify` (incl. astro check); manual part listings flagged after 120 days | Claude (Codex Q1 findings) | ✅ |
| 3.7 | Honesty: /prices/ shows last run health and "re-checked, unchanged" dates; /learn/ shows the open-data sources and access dates of auto-imported courses; unsourced electricity/power and part-description claims removed or reworded | Claude (Codex Q1 findings) | ✅ |
| 3.8 | A11y/l10n: focus ring ≥3:1 in both themes, header brand label and dark-mode chip contrast (Lighthouse), accessible names for all 43 tables, one date format (Taipei time), 噴頭 used consistently; same-day new price sources grouped in /updates/ and the feed | Claude | ✅ |

Not done, by decision: an evidence-level field on every schema (prices and government courses are dated records
from the source itself, now shown with their sources); splitting printers/brands into more routes (pages are 15–80 KB,
Lighthouse performance 96–100); pinning Actions to SHAs (low risk, Dependabot covers majors).

## V2.0 (2026-12-22) — one portal with STLFormosa model sharing

Branch `v2-integration`, local only: **not pushed and not deployed** (pushing `main` publishes the site). How to deploy: docs/DEPLOY.md. Content work: docs/CONTENT.md.

| # | Item | Status |
|---|---|---|
| 2.1 | Model sharing merged from the private repo `model-commons` (the only model-sharing project found; assumed to be STLFormosa). Same D1/R2 names and ids, additive migration 0003 | ✅ |
| 2.2 | Task-first home and 5-item navigation, site-wide search with synonyms, `/reviews/`, `/troubleshooting/` (16 symptoms), `/substitutes/` (13 items) | ✅ |
| 2.3 | Filament reviews 12 → 101, each with source label, conditions and a machine-checked quote | ✅ |
| 2.4 | Buying channels 28 → 53, including screw shops, hardware chains, art/model shops, crafts, plastics, extrusion and services | ✅ |
| 2.5 | Tools: `reviews:import`, `data:quotes`, `backup` (verify/restore), extended audit | ✅ |
| 2.6 | Information-only build for GitHub Pages still works (`PUBLIC_MODELS=0`) | ✅ |

Open: Taobao/Tmall/Shopee/JD reviews need a person (`reviews:import`); live D1/R2 has never been backed up; `/policies/` text needs owner review.
Codex research (R1 reviews, R2 channels) produced no file: quota ran out twice (next reset 2026-12-27). Done by Claude instead.
Not merged: `sinrich.com.tw` (robots disallow). Quotes for taiwaniot, dachscrew, cifong, mrjoe and craftcloud were read by hand; those servers refuse the project's bot (403/406).

## V2.1 (2026-12-22) — data expansion and unattended updates

Local branch `v2-integration` only, **not pushed, not deployed**. The update schedule starts working only after `main` contains this version.

| # | Item | Before → after |
|---|---|---|
| 3.1 | Filament reviews: store reviews via `fetch-store-reviews.mjs` + `build-reviews.mjs` (fixed rules, no AI), low-star and problem reviews read and rewritten by hand in `review-notes.yaml` | see `npm run data:weekly` report; 101 before |
| 3.2 | Shops: `/stores/` with county and district filters and a Google Maps button on every card (`build-stores.mjs`: hand-checked + official branch lists + OpenStreetMap) | 53 channels → 1,335 shops on the map (corrected in V2.2) |
| 3.3 | Brands: Open Filament Database, `depth: basic` | 35 → 129, 2,183 product lines |
| 3.4 | Troubleshooting 16 → 114, substitutes 13 → 90 items / 108 options, all 417 quotes re-read on the live pages | |
| 3.5 | `scripts/update.mjs weekly|monthly`, `.github/workflows/data-update.yml`, history on `/updates/` | docs/AUTOMATION.md |

Known limits: store reviews are English/German and mostly five-star; Taobao/Tmall/Shopee/JD/Amazon/Reddit/PTT need a person (`reviews:import`). Shops named only in OpenStreetMap were not phoned. Wikis of Creality, Elegoo, Snapmaker, QIDI, Flashforge and Sovol could not be read. `small_qty` is only set when the shop's own page says so (22 shops); do not infer it from the shop type.
Next: company/origin research for the 94 basic brands; `ziro, coex, eolas, sovol, flashforge, ambrosia, x3d-au` returned no reviews (perhaps rate-limited) and are retried by the weekly job.

## V2.2 (2026-12-22) — corrections after an independent review

Figures reported for V2.1 were too high: 912 channels counted 17 businesses twice and local chains once per shop. **De-duplicated total: 743** (707 on the map: 684 independents + 23 chains; + 53 online − 17 in both; an earlier note said 745, which was wrong).

| # | Item | Before → after |
|---|---|---|
| 4.1 | Google Maps: shops without a written address open at their stored point; the name search is a second link | 30 random shops opened in Chrome: 30 within 100 m |
| 4.2 | Review summaries: no automatic card for four stars or fewer, for any drawback or reservation, or when a rule is unsure. Those wait in `.cache/reviews-unread.json` | cards 2,339 → 1,799, of which 623 written by hand; 3,686 reviews counted, 853 of them wait for a person |
| 4.3 | PCTG and PETG-GF are materials of their own | 315 reviews moved out of PETG |
| 4.4 | `scripts/stores/blocklist.yaml`: irrelevant shops, merges, address conflicts | 1,335 → 1,258 shops |
| 4.5 | Typing "M3" or "防潮箱" finds the kinds of shop that sell it, specialists first (`src/lib/goods-search.ts`); the site search answers "M3 螺絲 台中" with the shops there | |
| 4.6 | Every troubleshooting buy link opens the shops for that item; 54 entries say 不需購買 | |
| 4.7 | Adding a file to a public model always returns it to review, also when an admin approved during the upload | |
| 4.8 | Substitutes: 3 repeats removed, 3 new ones added | 90 → 90 |
| 4.9 | Missing apostrophes ("didnt") read as a negation in every rule | 1 shown card corrected (`american-filament-f6de114bc75d42`) |
| 4.10 | 「每捲品質穩定」 was also claimed for "my go-to filament", a reliable shop or neat winding. Now three labels: 每捲品質穩定 / 品質穩定 / 買家的常用線材 | about 230 shown cards reworded; 19 reviews with no usable point left the count |
| 4.11 | Good only after tuning ("once I figured out…") waits for a person | found in a random sample of 40 (1 of 40) |

Full monthly run 2026-12-22 23:36 → 00:49, map data fetched fresh: 12 of 12 steps done, 50 new reviews, none of the 77 removed shops came back (1,258 shops before and after). `polymaker-us` answered HTTP 429; its 2,686 stored reviews were kept.

## V2.3 (2026-12-23) — owner's acceptance feedback: easy reviews, logos, many more shops

Local branch only: not pushed, not deployed.

| # | Item | Before → after |
|---|---|---|
| 5.1 | Why shops felt few: 83% of them came from OpenStreetMap volunteers (mostly central Taiwan), few specialist trades, small shops without a website were missing. New free sources: Overture Maps places and the tax register of open businesses (`scripts/stores/open_places.py`, rules in `scripts/lib/open-places.mjs`) | shops with map or shop-front data 1,258 → 4,793; plus 6,784 registrations shown apart, ranked last and marked 「只有營業登記，不一定有店面」 |
| 5.2 | Shop detail page, favourites on the device, 離我最近, shop names in the site search, split totals | |
| 5.3 | Map links opened in Chrome (20 random): map data 10 of 10 at the right spot; registrations 4 of 10 show the same shop, 2 of 10 another shop, 4 of 10 nothing. So registrations are never added to the headline number | |
| 5.4 | Member reviews (migration 0004, `worker/reviews.ts`): stars alone are enough, published at once, edit, delete, 有幫助, report (3 reports hide it), filters with real counts that combine. Links and contact details wait for the administrator | |
| 5.5 | Less to fill in: upload needs only a file and the rights confirmation; comments from 1 character; print results without a photo are public at once | |
| 5.6 | Official logos (`scripts/fetch_logos.py`, `src/data/logo-sites.yaml`, `public/logos`), initials otherwise; source and date in `logos.json` | 430 files, 2.2 MB, not in R2 |
| 5.7 | Unread reviews: a narrow rule for "but" that adds praise freed about 20 (every one read against the original); 230 short ones read by hand | unread 853 → 603; cards 1,799 → 2,033 |
| 5.8 | Updater: monthly steps places, register, logos; run for real on 2026-12-23 with raw files cached the same day | 4 of 4 steps done |

Open after V2.3: shops with both address and phone are still a minority. (Reviews and substitutes: see V2.3.1.)

## V2.3.1 (2026-12-24) — rest of the V2.3 brief, done while the owner is away

Local branch only: not pushed, not deployed.

| # | Item | Result |
|---|---|---|
| 5.9 | The last 603 unread reviews read by Claude, one by one | 592 summaries, 11 left out (not tried yet, not about the filament, or another product); unread 0; cards 2,033 → 2,625; total 3,677 → 3,666 |
| 5.10 | Checks: every number in the 592 summaries is in the original (10 exceptions looked at: unit conversions or ".12" written as 0.12); a random sample of 29 compared again by the same reader, no error found. No second reader has checked them | |
| 5.11 | Substitutes, each with a machine-checked quote | 90 → 102 |
| 5.12 | Walkthrough as an experienced user (25 technical searches, filters, desktop and 390 px). Fixed: no filter by printer; PETG-CF and PLA-CF missing from the material buttons; site search never mentioned reviews; "MGN12" and "T型螺帽" found nothing useful; "warping" became 「翹曲ing」; unknown Latin words listed unrelated pages | `/data/review-words.json`, 102 kB compressed, loaded only on the search page |
| 5.13 | Test results | types 0 errors, 157 unit tests, 11,646 internal links, 131 browser steps, information-only build: all passed |

Decisions made without the owner: no more shops are added just to pass 5,000 (207 short), because the remaining free source is the tax register, which does not prove a shop front.
A note with `conditions: ""` in `review-notes.yaml` means the automatic conditions were wrong; none are shown then.

Waiting for the owner: hands-on acceptance; going live (back up the live D1 and R2 first); is `model-commons` really STLFormosa; reading `/policies/`.

## V2.4 (2026-12-24) — launch, authorised by the owner after accepting V2.3.1

| # | Item | Status |
|---|---|---|
| 6.1 | Donation page (TWQR, 街口支付, LINE Pay), ported from the Women's Safety Map: `src/config/sponsor.json`, `src/lib/sponsor.mjs`, `docs/SPONSOR.md`. Hidden until a code is set | ✅ tested with placeholder images; owner's codes not set |
| 6.2 | Identity of STLFormosa: `model-commons` is the only model-sharing project in the owner's GitHub account and PC index, and no session or file names another one. The new Worker uses its database and files; the old Worker is left as it is | ✅ strong but indirect evidence |
| 6.3 | `/policies/`: personal-data notice, reviews, donations, liability, dates | ✅ written, not reviewed by a lawyer |
| 6.4 | Old database upgrade rehearsed with made-up data: back up, restore, 5 migrations, row and file kept | ✅ not yet done with the live data |
| 6.5 | Information site on GitHub Pages, V2 (old version: tag `v1-final`) | ✅ live 2026-12-24: 19 pages at 1280 and 390 px, no broken images or script errors |
| 6.6 | Site search on the live site kept saying 「搜尋中」 for 6 s although pages were found; now the count appears first | ✅ fixed |
| 6.7 | Full site live on Cloudflare 2026-12-25: https://taiwan-3d-printing.trail-lion1275.workers.dev . Live data backed up (`backups/20261225-144841-remote`, copy in `S:/Backup/3d-portal`), restore and upgrade rehearsed with it, then 5 migrations applied; the owner's model and member kept. GitHub Pages forwards every page. Later pushes and data updates deploy by themselves (tested) | ✅ |
| 6.7a | Live checks with a temporary member (removed afterwards): upload, 3D preview, 48 MB file in 11 s, download identical, favourite, stars-only review, account deletion, limits, cross-site and admin refusals, development sign-in off, 11 pages at 1280 and 390 px | ✅ |
| 6.7b | Google sign-in: Google answers `redirect_uri_mismatch` | ❌ owner must correct the redirect address in Google Cloud; then test sign-in and approval in `/admin/` |
| 6.8 | Weekly (34 min) and monthly (77 min, all 15 steps) updates run for real on GitHub on 2026-12-24, no PC, no AI. The two 經濟部 investment lists and two 露天 prices refuse GitHub: old data kept | ✅ |
| 6.9 | Found by reading the monthly report: 19 map entries were no suppliers (adult doll shops, a church, a cram school, camper-van beds). Removed, blocked by rule, guarded by `tests/store-names.test.ts`. 4 duplicates merged. Dead websites taken off the cards (shops kept) only when they failed from GitHub and from Taiwan: about half of the "dead" links in the report open fine in Taiwan | ✅ 4,772 mapped + 6,780 registration-only |

Needed from the owner: the Google redirect address (6.7b), then a first sign-in and one approval in `/admin/`; receiving codes (optional).

## Log
- 2026-12-02 — Codex configured model `gpt-6.2-astra` unavailable on account; using `gpt-5.6-sol`.
- 2026-12-02 — Milestone 3 scaffold completed: Astro 7 static site, validated content collections, all specified routes, Pagefind, tests, link checker, and GitHub Pages workflow. `npm run verify` passed using Node 22.23.4.
- 2026-12-02 — Tech Lead review of scaffold: mobile horizontal overflow bug, hero line-break, sparse homepage → sent to D1.
- 2026-12-02 — Decision: every origin/ownership claim should carry a verbatim `quote`; brand segment renamed to `tw-company` vs `international` ("Taiwan-made" is only ever shown as 廠商宣稱 unless independently verified).
- 2026-12-02 12:00 — Codex usage limit hit (resets 16:13). Tech Lead implemented automation + data conversion directly.
- 2026-12-02 — Corrections from verification: ONION3D price is NT$600 (research said 480); eSUN ISO PDF now 404 → origin unknown; QTS origin → unknown.
- 2026-12-02 — "Mobile overflow" was a headless-Chrome screenshot artifact (min window 526px), not a site bug. Use the iframe harness for mobile screenshots.

- 2026-12-02 14:15 — Repo created (public): https://github.com/SleepyShiba94/taiwan-3d-printing ; Pages enabled (workflow). First deploy green. Actions bumped to Node-24 majors.
- 2026-12-02 — data-update run: 12 gov courses, 5/5 prices OK. data-audit run: issue #1 opened (278 URLs; 5/5 company registrations OK).
- 2026-12-02 — Audit follow-up: North-branch makerspace re-sourced (old PDF 404); 2 courses dropped (only source 404).
- 2026-12-02 — U1 (Codex) UI pass + 4 guides merged. Review fixes: `<filter-bar>` was display:inline (stray box); origin guide QTS wording.
- 2026-12-02 — R2 merged after verification: BotFeeder, Color Matrix, PING, Mastech, Phrozen, Pancolour, 印匠の糸, IWin Tech, 3DPW. All 統一編號 checked via GCIS; quotes re-read.
  - Correction: QTS homepage does state 「從原料到生產，我們堅持台灣製造」 → manufacturing back to `claim` (earlier downgrade only looked at the PLA page).
  - Held back: 明燿線材 (tw-3dp.com HTTP 520). 印匠の糸 company kept as `claim` (footer shows only English name; no source maps it to a 統一編號).

- 2026-12-02 15:20 — V1.1 batch 1 deployed (registry, compare table, reviews, security/SEO).
- 2026-12-02 — Verification of R3 (Codex): all 37 quotes re-fetched; 6 OK, 5 partial, 21 missing/garbled, 5 unreachable. Merged only what matched verbatim. Codex errors caught: SUNLU controller name mis-transcribed and 70.00% was of shares not votes; eSUN CQM PDF still 404; colorFabb support page 403 → not cited.
- 2026-12-02 — Key verified findings: SpiderMaker 100% held by 新光合成纖維 (GCIS directors); QTS has a 29.1% corporate shareholder; QTS, Phrozen, Pancolour appear in the 僑外資/陸資 register; none of 13 Taiwan companies in the 陸資名錄 (data to 2026-09); only Phrozen (1) and Pancolour (3) own registered factories. SUNLU and JAYO are both brands of 安徽三綠科技; Creality's issuer is 深圳市創想三維 (controlling group ~69.2% votes).
- 2026-12-02 — CI finding: ida.gov.tw and moea.gov.tw return 403 to GitHub runners (OK from Taiwan, any UA). Not bypassed: those lists keep their last data and their own date; GCIS still refreshes weekly. Refresh lists locally (`npm run data:registry`) quarterly.
- 2026-12-02 — Dependabot PR #2 (TypeScript 7) failed CI: peer conflict with @astrojs/check → closed; TS majors ignored.
- 2026-12-02 — NCC dataset 5996: 80 approvals across 7 printer brands. Bambu/Creality/Snapmaker/QIDI filed by their Chinese parents; ELEGOO by Taiwan importer 通星科技 until 2024, then a Shenzhen company; XYZprinting manufacturer = Cal-Comp (Thailand).
- 2026-12-02 — 印匠の糸 still not linked to a 統一編號: the operator footer gives "DMP Electronics INC." and an address matching 瞻營全電子 (23274902), but no source names both; findbiz is Cloudflare-challenged. Address match alone is not evidence.

- 2026-12-02 19:30 — R3b verified: 23/33 quotes exact (big improvement over R3 after the prompt demanded verbatim quotes). Merged: ELEGOO = 深圳市智能派科技 with a 2025 DJI strategic investment (36Kr), Anycubic Series B led by 國泰海通/達晨 (36Kr), R3D factory claim (Wuhu), Protopasta CF PLA resin = NatureWorks 4043D. Not merged: Flashforge BSE filing (TLS failure), Spectrum parent (aggregator, 429), Kingroon (withdrawn trademark only), colorFabb (support site 403), eSUN CQM (404).
- 2026-12-02 — R5b: 5 reports, all quotes/titles matched; 4 merged (QTS vendor video, 2× Prusament blog, Kexcelled 2016 class); diman.tw dropped (article body not readable to verify the summary). 12 reports / 9 brands total. Most priority brands have no qualifying public Taiwanese report yet (see research/A5_notes.md).
- 2026-12-02 — Compare table: community-report count column; desktop min-width so brand names no longer wrap mid-word.

- 2026-12-02 19:50 — Codex usage limit (reset 00:13). R6 had finished; R7 (parts) wrote nothing. Paused per user, auto-resumed 00:14.
- 2026-12-03 — R6 verification: 16 candidates, 12 passed price re-extraction + verbatim weight text; 4 on 3DMart deferred (HTTP 429 to us); PING dropped after it began returning 403 to our bot (not bypassed). fetch-prices now waits ≥8 s between requests to the same host.
- 2026-12-03 — R7 verification: 24/24 quotes present on pages, but quote presence ≠ correct variant. Hand checks: iCShop insert quote was the first variant (M2) whose price happened to equal M3×4×4 (confirmed from the shop's variant data); Infinity3DP "62cm" was a recommended length, not the length sold → dropped; 錦華 magnet page never states pack size → dropped; 3DMart A1 hardened nozzle variant price not confirmable → held. 21 listings merged.
- 2026-12-03 — Buying tips: of 16 cited technical sources, 7 returned 403/404 to our bot (K&J Magnetics, Bossard, SPIROL, 3M TDS, Magigoo, Gates, D-Force PDF). Only tips whose sentence was re-read on the page were published; magnets, screws, PTFE and GT2 belts have listings but no tips yet.

- 2026-12-04 — V1.3 audit: Lighthouse (live, mobile) home 100/96/100/100, prices 97/95/100/100, parts 96/95/100/100 (perf/a11y/best/SEO); a11y failures were brand-mark contrast in dark mode and the header link's aria-label → fixed. Codex Q1 audit: 6 P1 (3 data-job overwrite paths, missing visible sources, evidence schema), 8 P2; all but the evidence-schema item addressed.
- 2026-12-04 — CWA monthly-mean humidity is loaded from MonthlyMean/MOD/Taiwan_rh.html (UTF-8, robots.txt absent); figures in the guide re-read from it. Astro 7's Sätteri markdown rejects rehype plugins without an extra dependency → guides use relative links to site pages instead.

- 2026-12-04 — Independent review (research/Q2_review.md; a fresh Claude reviewer, because Codex hit its usage limit until 23:42) re-fetched every guide source. All CWA figures and Bambu/Prusa drying values confirmed. Fixed: 3 blockers — a Prusa dry-box sentence that came from a search summary of a different Prusa article (removed); the 產投 "pay first, claim later" claim cited a WDA URL that now serves an unrelated page (now cites the 桃竹苗分署 page for 80%/full subsidy and a 2013 MOL press release, labelled with its year, for the payment flow; also fixed on /learn/ and the subsidy guide, where the dead citation predated V1.3); the mobile menu search form reflowed the header at 360 px (one dropdown panel now). Also fixed: brand list keeps expandable evidence, price log always written, course guard allows a genuinely empty season, NCC guard ignores removed brands (NCC_ALLOW_DROP=1 override), weekly workflow ends red when any fetch fails, Pagefind preloads when idle (not with Save-Data/2G) to avoid swapping the input mid-typing.
- 2026-12-04 — Reviewer's claim that Bambu now recommends an enclosure for PETG was wrong; re-reading the table showed the opposite change: PLA/PETG/TPU and their CF/GF variants are "Open-frame or enclosed printer", so PETG-CF's 'recommended' on /tools/ was stale → corrected.

## Live
- Site: https://sleepyshiba94.github.io/taiwan-3d-printing/
- Audit issue: https://github.com/SleepyShiba94/taiwan-3d-printing/issues/1

## Backlog (by user value)
1. Retry the 4 deferred 3DMart price sources (Bambu PLA Basic/Matte, colorFabb WoodFill/Corkfill) and the 3DMart hardened-nozzle listing when the shop stops rate-limiting (`node scripts/dev/verify-price-candidates.mjs`, `scripts/dev/verify-part-listings.mjs`).
1b. /parts/ prices are manual snapshots: re-check quarterly with `scripts/dev/verify-part-listings.mjs`; add tips for magnets (grade/temperature), screws (A2-70 vs 12.9), PTFE, GT2 from sources readable to us.
2. Re-check 明燿線材 when tw-3dp.com is reachable; Pancolour/3DPW origin via a fixed product page.
3. Work through audit issue #1 monthly (youtube/geeetech failures are likely bot-blocking; verify by hand).
4. Quarterly: run `npm run data:registry` from a Taiwan connection (factory + PRC lists are blocked from CI).
5. Product-level component sourcing beyond NCC (e.g. hotend/board suppliers) has no reliable public source yet — keep `unknown`.
