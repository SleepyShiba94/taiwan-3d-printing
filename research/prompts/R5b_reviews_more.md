Follow AGENTS.md strictly. Write ONLY research/A5_community_reviews.yaml and research/A5_notes.md. Do not edit any other file.

Goal: more REAL Taiwanese user experiences with FDM filament brands. Evidence level `community`; never ratings.
Already collected (do not repeat these URLs): see src/data/reviews.yaml.
Priority brands (ids from src/data/brands.yaml), currently with no reports: bambu-lab, sunlu, elegoo, creality,
qts, atom, onion3d, dayli, ping, mastech, yinjiang, iwintech, 3dpw, prusament, jayo, kexcelled, eryone, overture,
colormatrix. Then any other brand.

ALLOWED sources only, publicly readable without login, and only if the site's robots.txt does not disallow
GPTBot, ChatGPT-User or ClaudeBot for that path (check robots.txt once per site and record the result in A5_notes.md):
- Taiwanese personal blogs on their own domains, Vocus (vocus.cc articles allow AI-input agents), WordPress/Blogger blogs.
- Taiwanese YouTube videos (use only the title/description you can actually see; do not guess video content).
- Taiwanese shop blogs/review posts (mark author_type: vendor).
EXCLUDED: PTT (robots disallows AI agents), Mobile01 (blocks automated access), Medium, HackMD, Pixnet if blocked,
Facebook, Dcard if blocked, Shopee/Ruten/momo product reviews (seller platforms; not individual posts).

One YAML item per report (same schema as src/data/reviews.yaml, plus `quote`):
- id: short slug
  brand_id: <id>
  product: product/material as named, or null
  url: exact URL (must open)
  title: post/video title verbatim
  platform: blog | YouTube | other
  posted: YYYY-MM-DD if shown, else omit
  author_type: individual | vendor | sponsored | unknown   (sponsored = discloses free sample/sponsorship)
  sentiment: positive | mixed | negative | question
  aspects: subset of [print-quality, consistency, diameter, moisture, smell, spool, color, strength, value, support, availability]
  summary: 1–2 sentences in YOUR OWN zh-TW words, ≤ 90 characters, what the poster reported
  quote: ≤ 40 characters copied EXACTLY from the page that names the brand and shows the experience (not published;
         the Tech Lead verifies it by machine — a mismatch rejects the item)
  accessed: 2026-12-02
Rules: no usernames, real names or contact info of individuals. Prefer posts since 2021 that describe actual use.
Max 4 items per brand. 0 is fine — list brands with nothing found in A5_notes.md with search terms tried.
Never fabricate; if you could not open the URL, do not include it. Validate the YAML parses with the `yaml` package.
