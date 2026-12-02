Follow AGENTS.md strictly. Write ONLY research/A4_community_reviews.yaml and research/A4_notes.md. Do not edit any other file.

Goal: collect REAL Taiwanese community experiences with FDM filament brands so users can read actual reports. These are `community` evidence — we never turn them into star ratings or present them as facts.

Brands to cover (ids from src/data/brands.yaml): spidermaker, qts, atom, onion3d, dayli, botfeeder, colormatrix, ping, mastech, phrozen, pancolour, yinjiang, iwintech, 3dpw, bambu-lab, polymaker, esun, sunlu, elegoo, creality, prusament, overture, jayo, kexcelled, colorfabb, eryone, geeetech, anycubic, kingroon.

Sources, in priority order (Taiwan-specific, publicly readable without login):
- PTT Printer3D board (https://www.ptt.cc/bbs/Printer3D/index.html) — search titles via https://www.ptt.cc/bbs/Printer3D/search?q=<keyword> ; read the post and its 推文.
- Mobile01 3D printer forum threads.
- Taiwanese personal blogs / Medium / Vocus / HackMD reviews; Taiwanese YouTube reviews (use the video page title/description; do not guess content you cannot see).
- Facebook groups are usually not readable without login — skip them.

For each report, one YAML item:
- id: short slug
  brand_id: <id>
  product: product/material as named in the post (e.g. "PLA", "PETG HF") or null
  url: exact URL of the post/video (must open)
  title: post title verbatim
  platform: PTT | Mobile01 | blog | YouTube | other
  posted: YYYY-MM-DD (from the post itself; omit if not shown)
  author_type: individual | vendor | sponsored | unknown   (vendor = seller/brand-run; sponsored = post discloses sponsorship/free sample)
  sentiment: positive | mixed | negative | question   (the poster's overall stance; "question" = asking for advice with replies)
  aspects: list from [print-quality, consistency, diameter, moisture, smell, spool, color, strength, value, support, availability]
  summary: 1–2 sentences in YOUR OWN zh-TW words (no copying), max 90 characters, describing what the poster reported. For PTT, you may summarise the overall tone of replies separately in `replies` (max 60 chars) if there are ≥3 substantive 推文.
  accessed: 2026-12-02
Rules: NO usernames, IDs, real names or contact info of individuals (privacy). Do not include posts older than 2019-01-01 unless nothing newer exists for that brand (then mark posted date). Prefer posts that discuss actual use. Max 6 items per brand; 0 is fine — list brands with nothing found in A4_notes.md. Never fabricate; if you could not open the URL, do not include it. A4_notes.md: method, search terms used, coverage per brand, caveats.
Validate the YAML parses (node -e with the 'yaml' package in node_modules).
