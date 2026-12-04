Follow AGENTS.md. This is a READ-ONLY audit. Write ONLY research/Q1_code_audit.md. Do not edit any other file.

You are auditing a live Astro 7 static site (source in src/, built output in dist/, data in src/data/*.yaml and
src/data/generated/, scripts in scripts/, tests in tests/). Audience: Taiwanese FDM 3D-printing users, mostly on phones.

Audit these areas and report concrete, evidence-backed findings (file:line or dist path + the exact snippet). No
generic advice: every finding must point at something in THIS repo. Prioritise by real user impact.

1. Accessibility (WCAG 2.2 AA): heading order per page, landmark usage, link text ("點此" etc.), table semantics
   (scope, caption), form labels in src/pages/tools.astro, focus visibility, colour contrast of CSS custom properties in
   src/styles/global.css (compute actual ratios for text/background pairs used), touch target sizes on mobile,
   `lang` attributes, images without alt, details/summary usage, skip link.
2. SEO: per-page <title> and meta description uniqueness and length across ALL dist/**/*.html (list duplicates and
   any title > 60 or description > 160 CJK-aware chars), canonical correctness, sitemap coverage vs dist pages,
   structured data (JSON-LD) presence/validity, og tags, hreflang/lang, robots.txt, 404 page.
3. Performance: total bytes per page in dist (HTML+CSS+JS), render-blocking resources, unused CSS rough estimate,
   Pagefind loading strategy, any large inline data, fonts.
4. zh-TW localisation: find Simplified Chinese characters or mainland terms (e.g. 打印, 软件, 信息, 视频, 质量, 默认,
   耗材 is fine, 激活, 屏幕) in user-facing text in src/ and src/data/*.yaml; inconsistent terminology (e.g. 線材 vs 耗材
   vs 材料 for filament; 噴頭 vs 噴嘴; 熱床 vs 平台); punctuation (half-width commas/parentheses in Chinese sentences);
   date formats.
5. Correctness/data integrity: anything rendered without a date or source that should have one; stale dates (accessed
   or captured_at older than 2026-09-01 shown without warning); price/unit math; dead internal links; empty states;
   pages where generated data could silently go empty after a failed automation run.
6. Maintainability: duplicated logic between pages/lib, dead code, scripts without tests, workflow files in
   .github/workflows (failure modes, secrets, permissions, schedules), dependency risk, how hard it is to add a brand /
   price source / part listing (count steps).

Output format for research/Q1_code_audit.md: one section per area; each finding as
`- [P1|P2|P3] <title> — <evidence path:line + snippet> — <user impact> — <concrete fix>`.
P1 = misleading/broken for users or legal/evidence-rule risk; P2 = clear usability/SEO/a11y loss; P3 = polish.
End with a top-10 list across all areas. Keep it under ~400 lines. Be honest: if an area is fine, say so briefly.
