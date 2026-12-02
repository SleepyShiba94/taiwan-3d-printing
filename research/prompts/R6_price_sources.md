Follow AGENTS.md strictly. Write ONLY research/A6_price_sources.yaml and research/A6_notes.md. Do not edit any other file.

Goal: more weekly-automatable filament price sources in Taiwan. Read src/data/price-sources.yaml (existing sources,
do not repeat) and scripts/lib/prices.mjs (extractors: JSON-LD Product/ProductGroup offers, Shopify
/products/<handle>.json, WooCommerce Store API /wp-json/wc/store/v1/products/<id>, regex pattern).
Priority: brands in src/data/brands.yaml with no price yet (spidermaker, botfeeder, ping, mastech, pancolour, 3dpw,
sunlu, elegoo, creality, prusament, jayo, kexcelled, colorfabb, fiberlogy, eryone, overture, anycubic, raise3d,
protopasta, spectrum, kingroon, geeetech, r3d, bambu-lab PLA), then PETG/TPU/ASA from any brand.
Requirements for every candidate:
- Sold by a Taiwan shop (official brand store, authorised dealer or established web shop), price in TWD.
- The page itself states the NET WEIGHT (e.g. "淨重 1kg", "1000g") — copy that text exactly into weight_quote.
  If the weight is not stated on the page, skip it (do not assume 1 kg).
- Machine-readable price: test it with the repo's extractor, e.g.
  node -e "import('./scripts/lib/prices.mjs').then(async m=>{const h=await (await fetch(URL)).text();console.log(m.extractJsonLdPrice(h,{variant:'...'}))})"
  and record the extracted price. If variants have different prices, give the `variant` text that selects one.
- robots.txt must not disallow the path for our user agent (TW3DPInfoBot) or for GPTBot/ChatGPT-User.
Output one YAML item per source, in the exact field format of src/data/price-sources.yaml
(id, brand_id, product, material, weight_g, seller, url, method, optional data_url / variant), plus:
  weight_quote: exact text from the page showing net weight
  extracted_price: number your extractor test returned
  accessed: 2026-12-02
A6_notes.md: what you checked, skipped (with reason), and robots results. Validate the YAML parses.
Never fabricate. 0 results for a brand is fine.
