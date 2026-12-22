# Research: filament user feedback and independent tests (read AGENTS.md first)

Output ONLY `research/v2/R1_reviews.yaml` (a YAML list) and `research/v2/R1_notes.md`. Do not touch any other file. Do not git commit.
Save the YAML after every 5 items so partial work survives.

Goal: 70+ distinct, useful feedback items about filaments a Taiwanese FDM user can buy. Brands of interest (ids):
spidermaker qts atom onion3d dayli bambu-lab polymaker esun sunlu elegoo creality prusament overture jayo kexcelled colorfabb
fiberlogy eryone geeetech anycubic r3d flashforge raise3d protopasta spectrum kingroon botfeeder colormatrix ping mastech
phrozen pancolour yinjiang iwintech 3dpw. New brands (tinmorry, hatchbox, inland, amolen, ziro, deeplee, kexcelled, landu, triplast ...) are welcome:
use a new lower-case id and add `brand_name` + `brand_website`.

Try ALL of these source families and record in the notes which ones were readable, which were blocked (HTTP status / login wall / robots) and what you tried:
Taobao/Tmall buyer reviews, JD.com reviews, Shopee TW reviews, Amazon reviews, Reddit, Bambu Lab / Prusa / Creality forums, V2EX / Zhihu /
SMZDM / Bilibili articles, PTT / Mobile01 / Dcard / Bahamut, YouTube (only when description/transcript is readable), CNC Kitchen, My Tech Fun,
Tom's Hardware, All3DP, 3DTechDB, FilamentColors, 3dprinting.com, personal blogs, manufacturer store reviews (Shopify/Judge.me/Loox widgets are readable in HTML/JSON).
Taobao matters most to the owner. Do not log in, do not solve captchas, do not bypass blocks, do not use mirrors that republish scraped reviews.
If Taobao is not readable, say so; NEVER label something as a Taobao review unless you read it on taobao.com / tmall.com itself.

Each item:
- id: kebab-case unique
  brand_id: ...
  product: exact product name
  material: PLA|PETG|ABS|ASA|TPU|PA|PC|PLA-CF|PETG-CF|PA-CF|other
  source_type: customer | independent-test | manufacturer | editorial
  source_label: zh-TW annotation such as "Reddit 使用者回報", "Amazon 買家評價", "CNC Kitchen 實測"
  platform: taobao|tmall|jd|shopee|amazon|reddit|forum|blog|youtube|brand-store|test-lab|media
  url: exact page opened
  title: page title as shown
  posted: YYYY-MM-DD, YYYY-MM or null
  accessed: today's date
  sentiment: positive|mixed|negative
  aspects: subset of [print-quality, consistency, diameter, color, adhesion, strength, stringing, moisture, spool, value, support, warping, clogging, heat]
  conditions: printer/temperature/speed/drying as reported, zh-TW, or null
  sample: number of reviews the statement covers when the page states it (e.g. 312 ratings), else 1
  summary: 1-2 sentences zh-TW (Taiwan wording), your own words, concrete, no usernames
  quote: verbatim text (max 25 words) copied exactly from the page that supports the summary; it will be machine-matched against the page

Rules: one item per distinct post/test; negative and mixed feedback is as valuable as positive (target at least 40% mixed/negative);
no search-snippet facts: open the page; if you cannot open it, leave it out. At most 5 items per page and 10 per brand.
