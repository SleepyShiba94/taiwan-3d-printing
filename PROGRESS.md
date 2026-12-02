# 進度追蹤 / Progress

Tech Lead: Claude · Implementation agent: Codex CLI (gpt-5.6-sol) · Started 2026-12-02

| # | Milestone | Owner | Status |
|---|---|---|---|
| 0 | Environment check (Codex, gh, Node 22) | Claude | ✅ done |
| 1 | Research: user needs, competitors, gaps | Claude | ✅ done (see docs/SPEC.md §1) |
| 1a | Research: filament brands & origins (26 brands) | Codex | ✅ done — Tech Lead spot-check 9/10 confirmed; QTS origin claim downgraded |
| 1b | Research: courses, makerspaces, events, communities, repair | Codex | ✅ done |
| 1c | Research: distributors, parts vendors, regulations | Codex | ✅ done — fix: Prusa also lists RealFun |
| 1d | Research round 2: more Taiwanese brands, 產地 labels | Codex | ⏳ running |
| 2 | Architecture & spec | Claude | ✅ done (docs/SPEC.md) |
| 3 | Scaffold site, schemas, layouts, pages | Codex | ✅ done |
| 4 | Convert research → validated YAML data + UI fixes (mobile overflow, homepage) | Codex + Claude | ⏳ running |
| 5 | Automation: courses API, price fetcher, audit workflow | Codex | ⏳ running |
| 6 | Tests, a11y/SEO/Lighthouse review | Codex + Claude | ⬜ |
| 7 | Deploy to GitHub Pages | Claude | ⬜ |

## Log
- 2026-12-02 — Codex configured model `gpt-6.2-astra` unavailable on account; using `gpt-5.6-sol`.
- 2026-12-02 — Milestone 3 scaffold completed: Astro 7 static site, validated content collections, all specified routes, Pagefind, tests, link checker, and GitHub Pages workflow. `npm run verify` passed using Node 22.23.4.
- 2026-12-02 — Tech Lead review of scaffold: mobile horizontal overflow bug, hero line-break, sparse homepage → sent to D1.
- 2026-12-02 — Decision: every origin/ownership claim should carry a verbatim `quote`; brand segment renamed to `tw-company` vs `international` ("Taiwan-made" is only ever shown as 廠商宣稱 unless independently verified).
