# 進度追蹤 / Progress

Tech Lead: Claude · Implementation agent: Codex CLI (gpt-5.6-sol) · Started 2026-12-02

| # | Milestone | Owner | Status |
|---|---|---|---|
| 0 | Environment check (Codex, gh, Node 22) | Claude | ✅ done |
| 1 | Research: user needs, competitors, gaps | Claude | ✅ done (see docs/SPEC.md §1) |
| 1a | Research: filament brands & origins (26 brands) | Codex | ✅ done — Tech Lead spot-check 9/10 confirmed; QTS origin claim downgraded |
| 1b | Research: courses, makerspaces, events, communities, repair | Codex | ✅ done |
| 1c | Research: distributors, parts vendors, regulations | Codex | ✅ done — fix: Prusa also lists RealFun |
| 1d | Research round 2: more Taiwanese brands, 產地 labels (research/prompts/R2_tw_brands.md) | Codex | ⬜ re-run after quota reset |
| 2 | Architecture & spec | Claude | ✅ done (docs/SPEC.md) |
| 3 | Scaffold site, schemas, layouts, pages | Codex | ✅ done |
| 4 | Convert research → validated YAML data | Claude (Codex quota out) | ✅ done — 26 brands, 12 printer brands, 28 vendors, 21 makerspaces, 17 courses, 7 events, 10 communities |
| 4b | UI/UX polish, homepage, 4 guides (prompt: research/prompts/D1_data_ui.md, needs trimming to UI+guides only) | Codex | ⬜ next, after quota reset |
| 5 | Automation: courses API, price fetcher, audit + registry check | Claude | ✅ done (12 gov courses, 5/5 prices live) |
| 6 | Tests, a11y/SEO/Lighthouse review | Codex + Claude | ⬜ |
| 7 | Deploy to GitHub Pages | Claude | ⬜ |

## Log
- 2026-12-02 — Codex configured model `gpt-6.2-astra` unavailable on account; using `gpt-5.6-sol`.
- 2026-12-02 — Milestone 3 scaffold completed: Astro 7 static site, validated content collections, all specified routes, Pagefind, tests, link checker, and GitHub Pages workflow. `npm run verify` passed using Node 22.23.4.
- 2026-12-02 — Tech Lead review of scaffold: mobile horizontal overflow bug, hero line-break, sparse homepage → sent to D1.
- 2026-12-02 — Decision: every origin/ownership claim should carry a verbatim `quote`; brand segment renamed to `tw-company` vs `international` ("Taiwan-made" is only ever shown as 廠商宣稱 unless independently verified).
- 2026-12-02 12:00 — Codex usage limit hit (resets 16:13). Tech Lead implemented automation + data conversion directly.
- 2026-12-02 — Corrections from verification: ONION3D price is NT$600 (research said 480); eSUN ISO PDF now 404 → origin unknown; QTS origin → unknown.
- 2026-12-02 — "Mobile overflow" was a headless-Chrome screenshot artifact (min window 526px), not a site bug. Use the iframe harness for mobile screenshots.

## Next steps
1. Codex: UI/UX pass (homepage with real data, filters for new schema, brand page channels/prices, makerspace access badges, course status sections) + 4 guides. Remove the D1 data/schema parts (already done).
2. Codex: R2 research (more Taiwanese brands, 產地 labels); Tech Lead verifies with GCIS API before merging.
3. Visual review at 390px + 1280px; Lighthouse check.
4. Deploy: `gh repo create SleepyShiba94/taiwan-3d-printing --public`, push, enable Pages (build_type=workflow), run data-update once.
