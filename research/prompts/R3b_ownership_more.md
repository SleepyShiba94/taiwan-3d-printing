Follow AGENTS.md strictly. Write ONLY research/A3b_ownership_origin.md. Do not edit any other file.

Goal: verified ownership, Chinese/HK capital, actual manufacturing location, and named raw-material/component sources
for these filament brands (ids from src/data/brands.yaml): anycubic, flashforge, raise3d, r3d, protopasta, spectrum,
kingroon, elegoo, esun, geeetech, eryone, colorfabb, prusament.
Read each brand's current entry in src/data/brands.yaml first and focus on what is still `unknown` or only `claim`.

Source priority (only pages you actually opened; never cite search snippets):
1. Stock-exchange filings / prospectuses (HKEXnews, SZSE/SSE disclosure PDFs, cninfo), national company registries
   (Companies House UK, KRS Poland, KvK NL, Czech justice.cz, HK Companies Registry e-search results, US state SOS).
2. Certification documents naming production sites (ISO 9001/14001 certificate annexes with addresses and scope,
   UL/TÜV product certificates listing "factory"), EU/UK DoC or PSTI statements naming the manufacturer.
3. The company's own legal pages (terms, imprint/Impressum, privacy policy naming the controller) and SDS/TDS PDFs.
4. Reputable press with named sources (e.g. 36Kr, Reuters, Caixin) for investment rounds — mark as press.
Treat brand marketing ("made in X", "our factory") as `claim`, never `verified`.
Do NOT infer ownership or origin from price, Alibaba listings, shipping origin, packaging, or similar photos.
A contracting entity in Hong Kong is NOT proof of HQ or parent. A regulatory "manufacturer" address is NOT proof of a factory.

Output format — EXACTLY like research/A3_ownership_origin.md (read it first): per brand a table with rows
營運法律主體／註冊地, 最終母公司／股東／投資人, 中國大陸／香港資本關聯, 實際製造地, 原料／關鍵零組件來源,
each with evidence level and a short zh-TW conclusion citing [n]; then a numbered source list where EVERY line is:
`N. <URL> — <title> — <publisher> — accessed: 2026-12-02。原文：「<verbatim quote copied from the page, ≤ 120 chars>」`
The quote MUST be an exact contiguous copy from the opened page or PDF text (the Tech Lead verifies every quote by
machine; a mismatch rejects the whole item). Use … only to join two exact fragments. Do not translate quotes.
Do not name individual people (shareholders who are natural persons → "一名自然人"); legal entities are fine.
Start the file with a section 「現有資料中應明確修正的項目」 listing concrete corrections to brands.yaml.
"Unknown" is a good answer. If you run low on budget, finish the brands you started and stop cleanly.
