Follow AGENTS.md. READ-ONLY review. Write ONLY research/Q2_review.md. Do not edit any other file.

Review the uncommitted changes in this repo (`git diff` plus untracked files from `git status --short`, ignoring
research/logs/). They implement fixes from research/Q1_code_audit.md and a UX pass for Taiwanese mobile users:
homepage task grid + recent updates, compact mobile table cards (src/styles/global.css), evidence badge without
sources, printers page collapse + jump nav, grouped "new price sources" updates, two new guides
(src/content/guides/humidity-storage.md, getting-started.md), ?q= search + lazy Pagefind + header/footer search forms,
fetch-health notes on /prices/, course data sources on /learn/, write guards for the data jobs (scripts/lib/guards.mjs),
audit stale-check for manual part listings, date formatting helper, focus ring, table accessible names.

Check, with file:line evidence:
1. Correctness bugs or regressions (logic, TypeScript, Astro templating, CSS that breaks layout on 360-420px or desktop).
2. Evidence-rule violations: any factual sentence in the two new guides or changed UI copy that is NOT supported by a
   source cited on that page. For the guides, fetch each cited source (use the project UA from scripts/lib/http.mjs,
   respect robots.txt, no header spoofing) and confirm every number and claim. CWA humidity figures come from
   https://www.cwa.gov.tw/V8/C/C/Statistics/MonthlyMean/MOD/Taiwan_rh.html (the table loaded by monthlymean.html).
3. zh-TW wording problems (Taiwan usage, punctuation) in the changed copy.
4. Accessibility problems introduced (labels, focus, live regions, duplicate ids — e.g. SearchBox ids, search forms).
5. Data-job guard logic: can a legitimate update now be blocked? Can a broken run still overwrite data?

Output: `- [BLOCKER|SHOULD|NIT] <title> — <file:line + snippet> — <why> — <fix>`. List only real issues; if a check
passes, say so in one line. Keep it under 150 lines.
