# Raipur Deal – Local Search and AI discoverability audit

Scope: current GitHub main and existing Google integration draft, representative public routes and their source. Previous browser inspection confirmed Search Console ownership and homepage indexed; previously published sitemap contained relative URLs. The public web retrieval tool could not access the domain in the current audit; current HTTP status, CDN bot access, index coverage, live database content, PageSpeed and rankings are not measured here. This is a source-code audit, not a full site crawl. No search-volume figures or ranking forecasts are assumed.

## Findings and fixes staged in PR #3

| Priority | Observed issue | Staged correction |
| --- | --- | --- |
| P0 | Sitemap and multiple canonical/social URLs included site-relative paths | Canonical origin is https://raipurdeal.com; deduplicate sitemap entries |
| P0 | Listing schema marked all non-events Product and every priced listing InStock | Product/Offer only for priced merchandise; no assumed availability or ratings; breadcrumbs for other types |
| P0 | Static homepage demo records had fixed prices, ratings and delivery times | Remove demo-only homepage sections; retain public navigation and live merchant sections |
| P0 | Static deals have no confirmed current offer/inventory data | Keep existing deal pages reachable but noindex and omit from sitemap until real listings are verified |
| P1 | Filter combinations and mismatched listing-type detail routes risk duplicate pages | Canonical/robots metadata for filters; wrong listing type returns not found |
| P1 | Area filters were interaction-only; group pages lacked canonical tags | Link area pages from active Raipur area records; server-side lookup; noindex empty groups; sitemap includes populated areas only |
| P1 | Several category titles lacked clear search intent or had unverifiable claims | Unique Raipur-focused metadata and visible navigation; avoid claiming universal coverage or rapid delivery |
| P1 | Resort and place schema included hardcoded review counts | Remove unverifiable aggregate ratings |
| P1 | ChatGPT Search crawler not explicitly named | Declare OAI-SearchBot public crawl access with private path restrictions; retain current training-bot policy |

## Local search intent targets (not verified search volume)

- Local shopping: online shopping in Raipur, local shops in Raipur, grocery and kirana shops in Raipur, electronics and clothing shops in Raipur.
- Local discovery: local businesses in Raipur, Shankar Nagar shops, Pandri shops, Telibandha businesses, Civil Lines shops, Mowa local stores. Locality URLs are generated only from current active Raipur areas; do not mass-produce duplicate combinations of categories and areas.
- Services and city guide: restaurants and cafes in Raipur, home services in Raipur, property and jobs in Raipur, local markets in Raipur.
- Merchant pages should include only supplied business name, actual address, genuine public contact details, category, inventory and delivery coverage. Avoid fabricated reviews, testimonials and delivery promises.

## Validation and deployment gate

- Run `node tests/local-seo.mjs` using the installed TypeScript dependency; test SEO URL helper, locality slug, noindex, demo guard, safe JSON-LD, correct product schema and bot rules.
- Full app typecheck/build and staged public database integration are required. Validate SSR HTML on homepage, directory, a populated locality, an empty locality, a real shop, a real product and wrong-type detail URLs.
- Query the live sitemap and confirm XML absolute URLs, 200 responses, no demo/empty URLs, Google Search Console submission, and GA4 Realtime after consent. Check the actual CDN/firewall path for Googlebot and OAI-SearchBot using verified crawler IP ranges. Do not change GPTBot training settings without a separate decision.
- Measure mobile Lighthouse and Core Web Vitals before/after; improve actual LCP, INP, CLS. Smaller homepage markup is a code-level improvement, not a measured speed gain.
- Confirm the branch and dependency versions connected to Lovable. No Lovable AI credits used; draft only until deployment gate passes.
- Search engines and ChatGPT choose what to index and cite. Crawl permission is not a guarantee of inclusion or ranking. See https://developers.google.com/search/docs/essentials and https://developers.openai.com/api/docs/bots.


## 23 December 2026 follow-up: measured live baseline, tested draft

Google PageSpeed Insights mobile lab report (03:13 IST): performance 82, accessibility 92, best practices 100, SEO 85. FCP 1.7 s, LCP 4.4 s, TBT 60 ms, CLS 0, speed index 4.5 s. Real-user field data unavailable. Report: https://pagespeed.web.dev/analysis/https-raipurdeal-com/i39cic9df7waoakukkusdr?form_factor=mobile
Live audit found an invalid relative canonical and five generic "READ MORE" links; potential savings reported for document latency (1,150 ms), render-blocking requests (680 ms), image delivery (110 KiB) and unused JS (101 KiB). These are estimates, not verified improvements.

Draft changes: rendered the above-the-fold hero directly with responsive eager image and high fetch priority; removed auto-rotation/framer-motion dependency from home carousel, retained manual buttons and horizontal touch swipe; use system fonts to avoid third-party render-blocking stylesheet (small typography change); lazy-load the trip planner background; improve local link labels and filter demo/non-Raipur merchant records from public directory/shop/phone/rotation, and demo listings from vertical indexes. Absolute canonical on privacy and terms. Rebuilt stale npm lockfile without changing package.json.

Validated source checkout hashes against GitHub (223 files, zero mismatches). npm install and npm ci dry-run succeeded after lockfile correction. TypeScript noEmit, production build, SEO regression checks passed. Six representative public SSR routes returned HTTP 200 with one H1 and absolute canonical against local loopback mock database. Sitemap HTTP 200 was parseable with 40 unique absolute URLs (empty mock database plus static content); nonexistent route HTTP 404. Real merchant/product/area DB queries and post-deploy metrics still require live verification.

IMPORTANT deployment gate: live domain raipurdeal.com is verified active on original Lovable project e96297bb-a07f-460d-ab63-80039a9d3a72, whose Git settings show connected repository zevarbsp/raipur-deal-finder-a7ae09b1, branch main. The authorized GitHub connection currently only exposes zevarbsp/raipur-deal-finder and returns 404 for the actual repo. This PR is a tested staging patch, not a production merge. Port changes only after access to the correct repository and source comparison. The original Lovable preview was out of date; do not use Lovable message/build AI or spend credits. No live deployment or GA4 realtime verification claimed.
