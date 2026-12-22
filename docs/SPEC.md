# 台灣3D列印資訊網 — Technical & Product Spec (v1)

> **V2 (2026-12-22) changes, which take precedence over the text below:** the site also has a model-sharing platform. One Cloudflare Worker (`worker/`) serves the static build and `/api/*`, with D1 (members, models, comments, favourites, makes, ratings, member reviews) and R2 (files, 9 GB cap). New collections: `troubleshooting`, `substitutes`; `reviews` and `vendors` gained fields (`src/content.config.ts` is the reference). Public pages show a source label for reviews, not a link; URLs and quotes stay in the data files. GitHub Pages remains possible as an information-only build.

Owner: Tech Lead (Claude). Implementation: Codex CLI. Last updated 2026-12-02.

## 1. Product thesis (from research)
Existing Taiwan resources are scattered: retailer blogs (biased), Facebook groups (unsearchable, repetitive questions), mainland-Chinese-language content (簡體, wrong terms/prices), and international databases (no TWD, no Taiwan channels). Nobody answers, with sources:
1. **"這個線材品牌是誰的？在哪裡做的？"** — origin/ownership transparency, Taiwan-made vs Taiwan brand made elsewhere. (core differentiator)
2. **"在台灣買多少錢？去哪買？"** — TWD price snapshots + where to buy printers, parts, filament; who is the authorized distributor / who does warranty repair.
3. **"哪裡學？哪裡可以用機器？"** — government-subsidized courses (auto-updated from Ministry of Labor open API), makerspaces, events, communities.

Principle: fewer things, done trustworthily. Every fact shows evidence level + source + verification date.

## 2. Architecture
- **Astro (static output)** + TypeScript. Plain CSS (no CSS framework). Minimal client JS (vanilla, for list filters).
- **Data = YAML files in `src/data/`**, validated by Zod schemas at build time (Astro content collections, `file()` loader). Build FAILS if a fact lacks a source or evidence level. This is the quality gate.
- **Generated data** (from automation) in `src/data/generated/*.json`, also schema-validated.
- **Search: Pagefind** (static index built post-build, CJK-capable, zero server cost).
- **Hosting: GitHub Pages** via GitHub Actions. `site: https://sleepyshiba94.github.io`, `base: /taiwan-3d-printing`. All internal links must respect `base` (use a helper).
- **Automation: GitHub Actions cron** (free) running Node scripts in `scripts/`:
  - `fetch-courses` (weekly): Ministry of Labor 產投 course open API → filter 3D列印/積層製造/3D建模 keywords → `generated/courses.json`.
  - `fetch-prices` (weekly): for product URLs listed in `src/data/price-sources.yaml`, read schema.org JSON-LD `Offer` (or Shopify `/products/<handle>.json`) → append to `generated/prices.json` (keeps history). Respect robots.txt, 1 request / 3 s, identify with a generic UA. Failed fetches are recorded, never invented.
  - `audit` (weekly): link check of all source URLs + staleness report (entries whose `last_verified` is older than 180 days) → opens/updates a single GitHub issue "資料健檢報告".
  - Scripts commit changes → push triggers deploy.
- Cost: $0/month.

## 3. Evidence model (shared Zod schema)
```ts
Source   = { url: string(url), title: string, accessed: date, publisher?: string }
Evidence = 'verified' | 'claim' | 'community' | 'unknown'
Fact<T>  = { value: T | null, evidence: Evidence, sources: Source[], note?: string }
// refine: evidence !== 'unknown' ⇒ sources.length ≥ 1 ; evidence === 'unknown' ⇒ value may be null
```
UI labels: verified=「已查證」(green), claim=「廠商宣稱」(blue), community=「社群回報」(amber), unknown=「未查到可靠資料」(gray). Each badge links/expands to its sources with accessed dates.

## 4. Collections (src/data/*.yaml)
- `brands` — filament brands: id, name, name_zh?, website, segment ('tw-made' | 'tw-brand' | 'international'), summary (zh-TW, own words), company: Fact<{legal_name, registry_id?, location}>, parent: Fact<string>, manufacturing: Fact<string[] (ISO country codes)>, hq_country: Fact<string>, materials: string[], tw_channels: [{name, url, kind: 'official'|'authorized'|'retailer'|'platform'}], last_verified: date.
- `printer_brands` — printer brand → tw_distributors [{name, url, authorized: Fact<boolean>}], service/warranty notes: Fact<string>, last_verified.
- `vendors` — shops for parts/components/filament: name, url, kinds[] (filament, parts, electronics, extrusion, hardware, printers), city?, physical_store: boolean, notes, evidence/sources, last_verified.
- `makerspaces` — name, city (one of 22 縣市), address, public_use: Fact<string>, fees?: Fact<string>, url, last_verified.
- `courses` (curated, non-government) — name, provider, kind ('university'|'community-college'|'private'|'online'), city|'online', url, sources, last_verified.
- `events` — name, organizer, start?, end?, typical_month?, venue, city, url, sources, last_verified.
- `communities` — name, platform, url, focus, sources, last_verified.
- `guides` — Markdown content collection (`src/content/guides/*.md`), frontmatter: title, description, updated, sources[].
- `price-sources.yaml` — [{id, brand_id, product, material, weight_g, seller, url}].

## 5. Pages (all zh-TW, `<html lang="zh-Hant-TW">`)
| Route | Purpose |
|---|---|
| `/` | Hero search, 3 core questions as entry cards, upcoming events, recently verified entries |
| `/filaments/` | Brand directory: filters (台灣製造 / 台灣品牌 / 國際品牌, material, evidence of origin), text filter |
| `/filaments/[id]/` | Brand detail: facts table with evidence badges + sources, channels, price snapshots |
| `/prices/` | TWD price table (NT$/kg normalized), seller, date; history per item |
| `/printers/` | Printer brands → Taiwan distributors, warranty/service |
| `/buy/` | Where to buy parts & components (vendors, by category, city) |
| `/learn/` | Gov subsidy explainer + auto course list + curated courses |
| `/makerspaces/` | By region/city |
| `/events/` | Upcoming + recurring |
| `/community/` | Groups, forums, channels |
| `/guides/`, `/guides/[slug]/` | Few high-quality guides |
| `/about/` | Methodology, evidence levels, correction process (GitHub issue link), disclaimer |
| `/404` | |

## 6. SEO / quality bars
- Unique `<title>`/meta description per page, canonical, OpenGraph, `sitemap-index.xml` (@astrojs/sitemap), `robots.txt`, JSON-LD (WebSite+SearchAction, Organization on brand pages is NOT used—use `Dataset`/`ItemList`; `Event` on events; `Article` on guides).
- Mobile-first, responsive tables (cards on narrow screens), WCAG AA contrast, keyboard accessible filters, works without JS (filters are progressive enhancement).
- Lighthouse targets: Perf ≥ 90, A11y ≥ 95, SEO ≥ 95 (mobile).
- Tests: `npm test` = Vitest unit tests (schema refinements, price parsing, course filter, base-path helper) + `npm run check` (astro check) + post-build internal link check on `dist/`.
