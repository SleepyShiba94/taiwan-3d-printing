# Research: where Taiwanese makers can buy things, beyond 3D-printing shops (read AGENTS.md first)

Output ONLY `research/v2/R2_channels.yaml` and `research/v2/R2_notes.md`. Do not touch any other file. Do not git commit. Save after every 5 items.
Existing data (do not repeat): src/data/vendors.yaml, src/data/parts.yaml, src/data/part-listings.yaml.

Goal: 60+ purchasing channels, most of them NOT 3D-printing shops, both physical and online, Taiwan first. Think about who really sells each thing:
- screws/nuts/heat-set inserts: fastener specialists (螺絲專賣店), 五金行 chains, industrial suppliers (MISUMI, RS, MonotaRO, ...), electronics shops
- magnets, bearings, belts, pulleys, linear rails, springs, aluminium extrusion, acrylic, metal rods: magnet makers, bearing dealers, 傳動 shops, extrusion shops
- electronics (motors, fans, heaters, thermistors, LEDs, switches, power supplies, Arduino/ESP32): electronics stores incl. 光華商場 and city shops, DigiKey, Mouser, LCSC
- adhesives, primer, paint, sandpaper, resin/UV glue, putty, airbrush: art supply, model/hobby shops, building-material shops
- drying & storage: airtight boxes, desiccant, humidity meters, dry cabinets: household/kitchen/camera channels
- tools: calipers, cutters, deburring, tweezers, soldering irons: tool shops, hardware chains (特力屋, 振宇五金, 寶家 ...)
- keychain rings, clock movements, LED bases, hooks, eyes, jewellery findings, packaging: craft shops and wholesale areas
- cross-border: Taobao, 1688, AliExpress, Amazon, JD (shipping/tax facts only from official pages)
- printing service bureaus, CNC/laser cutting services, metal printing, scan services

Each item:
- id, name, url, categories: [fasteners|magnets|motion|electronics|adhesives|finishing|storage|tools|crafts|materials|filament|parts|services|cross-border]
  kind: specialist|hardware-chain|electronics|industrial|marketplace|art-hobby|household|craft|service
  region: tw|international ; city: (e.g. 臺北市) or null ; physical_store: true|false ; address: as published by the business or null
  good_for: zh-TW, concrete things a 3D printing user buys there (1-2 sentences, own words)
  search_terms: zh-TW keywords that work on that site, list
  min_order_note: zh-TW or null (only if the page states it)
  sources: [{url, title, accessed, quote}]   # quote = verbatim text (max 25 words) proving they sell these goods; machine-matched
Second top-level section in the same file as `substitutes`: 25+ entries {need, alternatives: [zh-TW], why: zh-TW, caution: zh-TW or null, sources: [{url,title,accessed,quote}]}
for compatible/substitute parts and materials (e.g. nut instead of heat-set insert). File shape: {channels: [...], substitutes: [...]}.

Only pages you actually opened. Unknown stays null. No guesses about stock, price or hours.
