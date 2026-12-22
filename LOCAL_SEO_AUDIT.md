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
