Follow AGENTS.md strictly. Write ONLY research/A7_parts_listings.yaml and research/A7_notes.md. Do not edit any other file.

Goal: help Taiwanese FDM makers buy common hardware and consumables. For each item below, find 2–5 CURRENT product
listings sold in Taiwan (prices in TWD), preferring specialist 3D-printing / electronics / hardware web shops listed in
src/data/vendors.yaml, plus other Taiwan web shops (e.g. icshop, taiwaniot, playrobot, 3dmart, misumi, PChome 24h).
Check each site's robots.txt once; skip sites that disallow GPTBot, ChatGPT-User or ClaudeBot for product paths
(100y.com.tw does) or that block automated access; record the result in A7_notes.md. Skip Shopee and Ruten listings
(marketplace sellers change constantly and pages are often not machine-readable) unless no other source exists.

Items (use these item ids):
- heat-set-insert-m3   熱熔／熱壓銅螺母 M3 (also note M2 / M2.5 / M4 if the same listing offers them)
- magnet-6x3           釹鐵硼強力磁鐵 圓形 6×3 mm (also 6×2, 8×3, 10×3 if offered)
- screw-m3-socket      M3 內六角螺絲（不鏽鋼或 12.9 級），組合包或單一長度
- bearing-608zz        608ZZ 軸承
- nozzle-brass-04      0.4 mm 黃銅噴頭（MK8 或 E3D V6 規格）
- nozzle-hardened-04   0.4 mm 硬化鋼／耐磨噴頭（列印 CF/GF 線材用）
- ptfe-tube-2x4        鐵氟龍管 PTFE 內徑 2 mm × 外徑 4 mm
- pei-sheet            PEI 彈簧鋼板（列印平台）
- bed-adhesive         列印平台專用膠／口紅膠
- ca-glue              瞬間膠（黏合 PLA 成品用）
- desiccant            矽膠乾燥劑（可重複烘乾）或防潮箱
- gt2-belt-6mm         GT2 6 mm 同步皮帶

One YAML item per listing:
- item: <item id>
  seller: shop name
  url: exact product page URL (must open; no search pages)
  title: product title copied verbatim
  spec: the size/variant you priced (e.g. "M3×5×4 黃銅, 100 入")
  pack_qty: integer number of pieces (or meters for tube/belt, grams/ml for glue) included at that price
  pack_unit: pcs | m | g | ml | set
  price_twd: number (the price shown for that exact variant, before shipping; no coupons)
  price_quote: ≤ 60 characters copied EXACTLY from the page that contains the price (e.g. "NT$120")
  qty_quote: ≤ 60 characters copied EXACTLY from the page that shows the quantity/pack size
  origin_quote: ≤ 60 characters copied EXACTLY if the page states country of origin or manufacturer (e.g. "產地：台灣"), else null
  brand: brand as stated on page, else null
  accessed: 2026-12-02
Rules: never estimate or convert prices; if the price depends on an unselected variant and you cannot tell which, skip it.
Quotes must be exact contiguous copies (the Tech Lead verifies by machine; mismatches are rejected).
Do not infer origin from price or photos — only origin_quote text. No personal data of private sellers.
A7_notes.md: per item, what to look for when buying (2–4 bullet points of practical, factual spec advice, each with a
source URL to a manufacturer datasheet or reputable technical page you opened, e.g. insert hole diameter tables,
magnet grade N35/N52, 608ZZ dimensions), plus coverage gaps. Validate the YAML parses with the `yaml` package.
If you run low on budget, finish the items you started and stop cleanly.
