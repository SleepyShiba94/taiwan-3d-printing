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

- 2026-12-02 14:15 — Repo created (public): https://github.com/SleepyShiba94/taiwan-3d-printing ; Pages enabled (workflow). First deploy green. Actions bumped to Node-24 majors.
- 2026-12-02 — data-update run: 12 gov courses, 5/5 prices OK. data-audit run: issue #1 opened (278 URLs; 5/5 company registrations OK).
- 2026-12-02 — Audit follow-up: North-branch makerspace re-sourced (old PDF 404); 2 courses dropped (only source 404).
- 2026-12-02 — U1 (Codex) UI pass + 4 guides merged. Review fixes: `<filter-bar>` was display:inline (stray box); origin guide QTS wording.
- 2026-12-02 — R2 merged after verification: BotFeeder, Color Matrix, PING, Mastech, Phrozen, Pancolour, 印匠の糸, IWin Tech, 3DPW. All 統一編號 checked via GCIS; quotes re-read.
  - Correction: QTS homepage does state 「從原料到生產，我們堅持台灣製造」 → manufacturing back to `claim` (earlier downgrade only looked at the PLA page).
  - Held back: 明燿線材 (tw-3dp.com HTTP 520). 印匠の糸 company kept as `claim` (footer shows only English name; no source maps it to a 統一編號).

## Live
- Site: https://sleepyshiba94.github.io/taiwan-3d-printing/
- Audit issue: https://github.com/SleepyShiba94/taiwan-3d-printing/issues/1

## Backlog (by user value)
1. More price sources: need pages that state net weight + machine-readable price. Candidates checked and skipped for now: Bambu PLA on 3DMart (no net weight on page), Color Matrix PLA-U, BotFeeder Neo PLA on 3DMart (weight not confirmed).
2. Re-check 明燿線材 when tw-3dp.com is reachable; Pancolour/3DPW origin via a fixed product page.
3. Work through audit issue #1 monthly (youtube/geeetech failures are likely bot-blocking; verify by hand).
