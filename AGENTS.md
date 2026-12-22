# 台灣3D列印資訊網 — Agent Rules

You are an implementation agent. The Tech Lead (Claude) reviews everything you produce.

## Product
A trustworthy, Traditional Chinese (zh-TW, Taiwan usage: 線材, 噴頭, 熱床, 列印, 軟體, 資訊) information hub for Taiwan's FDM 3D printing community.

## Non‑negotiable data rules
1. **Every factual claim must have a source** (URL + title + the date you accessed it, `accessed: YYYY-MM-DD`). No source → it does not go in.
2. **Classify every claim** with exactly one evidence level:
   - `verified` — confirmed by an authoritative or independent source: government registry (e.g. 經濟部商工登記 findbiz.nat.gov.tw), official filings, certification bodies, reputable press reporting with named sources, or the company's own legal/corporate disclosures (annual reports, "about us" naming legal entity + address).
   - `claim` — stated by the manufacturer/seller itself in marketing (e.g. "MIT 台灣製造", "made in Taiwan" on a product page). Report it as "廠商宣稱".
   - `community` — opinions or reports from forums/groups/reviews. The data file must hold the URL of the specific post; the page shows a source label (「來源：…」) and need not link (owner decision 2026-12-22). Never present as fact.
   - `unknown` — not found. Say "未查到可靠資料". **Unknown is a perfectly good answer.**
3. **Never speculate about ownership or country of origin.** Do not infer "Chinese-owned" or "made in China" from price, packaging style, Alibaba listings, or similar product photos. Only state what a source states.
4. **Never fabricate reviews, ratings, prices, quotes, URLs, or company details.** If you cannot open a page, do not cite it.
5. Prices are snapshots: record price, currency, seller, URL and date. Never present a price without its date.
6. Prefer primary sources (official sites, government pages) over aggregators. Do not copy large text verbatim; summarize in your own words (copyright).
7. Respect robots.txt and logins. Taobao, Tmall, Reddit, Zhihu and PTT disallow automated reading: reviews from there are only added by a person with `npm run reviews:import`.
8. Store reviews in `src/data/generated/store-reviews.json` are machine-collected by `scripts/fetch-store-reviews.mjs` from shops that allow it, summarised by fixed rules, and shown as 「自動整理」. Hand-written summaries go in `src/data/review-notes.yaml`. Every other new review, troubleshooting step or substitute needs a short verbatim `quote` and must pass `npm run data:quotes -- <file>`.
9. Do not include personal data of private individuals (names/phones of private sellers etc.). Business contact info that the business publishes is OK.

## Engineering rules
- Keep it simple and cheap to run: static site, data in version-controlled files, free hosting.
- Code and comments in English; all user-facing text in zh-TW.
- Run the build and tests before declaring a task done. Report honestly what failed.
- Do not add dependencies without a clear reason.
