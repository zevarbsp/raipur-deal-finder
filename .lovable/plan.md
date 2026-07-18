
# Raipur Deal — Engineering Rulebook

Single source of truth for every module. If a rule here conflicts with a casual convention someone brings in, this document wins. No code, no schema, no components — just the standards every future feature must pass.

---

## 1. Technology Stack (locked)

| Layer | Choice | Why locked |
|---|---|---|
| Frontend | React 19 + TanStack Start v1 (SSR on Cloudflare Workers), Vite 7 | Template default; SSR + edge for SEO & p95 |
| Styling | Tailwind v4 (`src/styles.css` tokens) + shadcn/ui + Radix | Semantic tokens = themable, a11y-correct primitives |
| State (server) | TanStack Query (canonical: `ensureQueryData` in loader + `useSuspenseQuery` in component) | Zero waterfalls, SSR-friendly |
| State (client) | React hooks + URL search params (`Route.useSearch`) | No Redux/Zustand until proven need |
| Backend | TanStack `createServerFn` (RPC) + `/api/public/*` server routes (webhooks/cron/sitemaps) | One runtime, one auth model |
| Database | Lovable Cloud (Postgres) | Managed, RLS-native |
| Auth | Lovable Cloud — email/password + Google + Phone OTP | MVP default; SAML later |
| Storage | Lovable Cloud Storage, signed URLs, per-user path policies | RLS applies to files |
| Realtime | Lovable Cloud Realtime (chat, order status) — Phase 3+ | Same platform, no new infra |
| Search | Phase 1: Postgres FTS + `pg_trgm` behind a `search/` interface. Phase 3+: Meilisearch/Typesense swap | Interface-first = zero rewrite later |
| Maps | MapLibre GL + OpenStreetMap tiles (self-costed CDN) | No Google billing; edge-friendly |
| Payments | Razorpay (primary, India) via `/api/public/webhooks/razorpay` | Local rails, UPI/cards/wallets |
| Notifications | WhatsApp Business API (MSG91 or Gupshup) primary + Web Push + transactional email (Resend) | WhatsApp is the India channel |
| Analytics | PostHog Cloud (product) + server-side event ingest via server fn | Session replay, funnels, feature flags in one |
| AI | Lovable AI Gateway (Gemini default for chat/copywriter, embeddings for search/RAG) | No key management |
| Error tracking | Bundled Lovable error reporting (already wired) | Do not add Sentry until MVP+ |
| CI | Lovable-managed builds; add GitHub Actions later for typecheck/lint/test gates | Keep bootstrap light |

**Do not introduce:** Redux/Zustand/Jotai, react-router-dom, Prisma/Drizzle, Node-only npm packages (child_process, sharp, canvas, puppeteer), styled-components/emotion, Moment.js, lodash (use native), MUI/Chakra/Ant. Any exception requires a written ADR (§8).

---

## 2. Development Standards

### Folder structure (canonical)

```text
src/
├── routes/                      # File-based routing ONLY; no src/pages/
│   ├── __root.tsx
│   ├── index.tsx
│   ├── c.$category.tsx
│   ├── n.$neighborhood.tsx
│   ├── b.$slug.tsx
│   ├── deals.tsx / deals.$slug.tsx
│   ├── _authenticated/          # Managed gate (do not author route.tsx by hand)
│   ├── _vendor/
│   ├── _admin/
│   └── api/public/*             # Webhooks, sitemaps, health, cron
├── modules/                     # Vertical logic (self-contained)
│   ├── _shared/                 # Cross-module primitives (adapters, filter DSL, geo)
│   ├── deals/ · directory/ · restaurants/ · services/ · jobs/ · events/ · commerce/ · blog/ · wallet/ · reviews/ · notifications/
│   └── <vertical>/{queries,mutations,components,hooks,schemas,*.functions.ts,*.server.ts}
├── components/
│   ├── ui/                      # shadcn primitives (do not modify)
│   ├── layout/                  # AppShell, TopBar, BottomNav, Footer
│   ├── shared/                  # ListingCard, MerchantCard, TrustCluster, FilterSheet, AnswerBlock, EmptyState, Skeletons
│   ├── forms/                   # PhoneOtpInput, AddressPicker, MediaUploader
│   └── seo/                     # JsonLd*, Breadcrumbs, OgImage helpers
├── lib/
│   ├── supabase/                # Generated clients (do not touch)
│   ├── auth/ · geo/ · search/ · format/ · analytics/ · ai/
├── hooks/                       # Cross-module hooks only
├── integrations/                # Generated (Supabase auth-middleware, client.server)
├── styles.css · router.tsx · start.ts · server.ts
```

**Placement rule (enforced by review):** used by ≥2 modules → `components/shared` or `lib/*`. Single-vertical → inside `modules/<vertical>/`. No exceptions.

### Naming conventions

| Thing | Convention | Example |
|---|---|---|
| React component file | `PascalCase.tsx` | `ListingCard.tsx` |
| Hook file | `use-kebab.ts` | `use-hydrated.ts` |
| Utility / non-component | `kebab-case.ts` | `format-inr.ts` |
| Server fn module | `<action>.<entity>.functions.ts` | `list.deals.functions.ts` |
| Server-only helper | `*.server.ts` | `whatsapp.server.ts` |
| Route file | flat dot-separated, TanStack | `c.$category.$subcategory.tsx` |
| Zod schema | `<entity>.schema.ts`, exports `<Entity>Schema` + `type <Entity>` | `deal.schema.ts` |
| Test | co-located `*.test.ts` | `format-inr.test.ts` |
| CSS token | `--kebab-case` semantic name | `--color-surface-elevated` |

### Component architecture

- **One card, many variants** — `ListingCard` renders every vertical via a discriminated `variant` prop. No `DealCard`, `RestaurantCard`, `PropertyCard`.
- **Presentational vs container split:** presentational lives in `components/shared`; container (data + hooks) lives in `modules/<vertical>/components`.
- **No prop drilling >2 levels** — hoist to route context or a scoped provider.
- **Server data flows via TanStack Query only** — never `useEffect + fetch`, never `useState` for server data.

### Import rules

- `@/` alias for `src/*`. No `../../..`.
- Barrel `index.ts` files ONLY in `components/ui` (shadcn's convention) — nowhere else (kills tree-shaking + code-splitter effectiveness).
- Client-imported files must not import `*.server.ts` or anything from `integrations/supabase/client.server`.
- Server fn handlers read `process.env.*` inside `.handler()` only, never at module scope.
- Never import a browser-only lib (Leaflet/MapLibre, chart libs) statically in a route module — dynamic `import()` behind `<ClientOnly>`.
- Never import from `react-router-dom`. Always `@tanstack/react-router`.

### API naming (server functions)

- Verbs: `list`, `get`, `create`, `update`, `delete`, `action` (domain verbs like `claimDeal`, `bookService` fall under `action`).
- Every server fn has `.inputValidator(zod)` before `.handler()`. No exceptions.
- Protected fns use `.middleware([requireSupabaseAuth])`; role checks happen inside handler via `context.supabase` querying `has_role`/`has_business_access`.
- Public endpoints (webhooks, sitemaps) live under `src/routes/api/public/*` and MUST verify signatures / secrets inside the handler.

### Database naming (for future migrations)

- Tables: `snake_case`, plural (`businesses`, `wallet_transactions`).
- Columns: `snake_case`, singular; timestamps always `created_at`, `updated_at`, soft-delete `deleted_at`.
- Primary keys: `id uuid default gen_random_uuid()`.
- Foreign keys: `<referenced_singular>_id` (`business_id`, `city_id`).
- Booleans: `is_*` / `has_*`.
- Enums: `snake_case` type name + values (`app_role`: `consumer|vendor|city_admin|super_admin`).
- Every `public.*` table: `GRANT` block co-located, then `ENABLE RLS`, then policies (per platform rule).
- Every table: `(city_id, created_at DESC)` index by default; add `(city_id, category_id, status)` for listables.

---

## 3. Coding Standards

- **TypeScript strict** on. No `any` in committed code; use `unknown` + narrow. `// @ts-expect-error` requires a reason comment.
- **Zod on every boundary** — server fn input, form submit, external API response. Types derived from schemas, not hand-written.
- **Errors:** throw typed domain errors (`AuthError`, `NotFoundError`, `ValidationError`, `RateLimitError`); server fn wrapper maps to HTTP. Never leak stack traces to clients. Never `catch` and swallow — either handle or rethrow.
- **Redirects in `beforeLoad`:** rethrow `isRedirect(e)` before generic error handling.
- **Logging:** structured (`{ level, event, actor_id, resource_id, city_id, ... }`) via a `lib/log` helper on the server; client uses console only in dev.
- **No console.log in committed client code** (lint-enforced). Toasts for user-visible errors.
- **Pure functions in `lib/`** — no side effects at import time (Cloudflare Workers disallow module-scope `crypto.randomUUID`, `Math.random`, I/O).
- **SOLID applied pragmatically:** single-responsibility per module folder; open/closed via variant props not forks; dependency inversion for `search/`, `notifications/`, `payments/`, `ai/` (interface + adapter).
- **KISS/DRY balance:** duplicate twice, extract on the third occurrence. Premature abstraction is worse than duplication.

---

## 4. Performance Standards

- **Bundle budget** (initial JS, gz): Home ≤ 180 KB, any leaf route ≤ 220 KB. CI check fails the build otherwise.
- **Images:** hero ≤ 60 KB AVIF, card ≤ 15 KB. Always `aspect-*` wrapper. Bundled assets via `vite-imagetools`; user uploads through image transformer with allow-listed hosts.
- **LCP preload** in leaf route `head().links` for the hero image only.
- **Lazy load:** any component >30 KB gz (maps, charts, editors, video) via `React.lazy` behind `<ClientOnly>` where applicable.
- **Code splitting:** automatic per route; do not import heavy modules across route boundaries.
- **Caching:**
  - Anonymous SSR (`/`, `/c/*`, `/n/*`, `/b/*`, `/deals*`, `/restaurants*`, `/blog*`): edge cache 60s SWR 300s.
  - Query cache keys: `[city, entity, id?, filters?]`. Mutations invalidate via `predicate` on `(city, entity)`, never `invalidateQueries()` bare.
  - Storage assets: `public, max-age=31536000, immutable` with content-hashed URLs.
- **Query optimization:** every list query paginated (max 24), every filter maps to an indexed column, `explain analyze` required for any new list endpoint hitting a table >100k rows.
- **Core Web Vitals targets** (p75, mobile India, 4G): LCP ≤ 2.0s, INP ≤ 200ms, CLS ≤ 0.05, TTFB ≤ 300ms edge / 600ms origin.

---

## 5. Security Standards

- **Auth:** email + Google + phone OTP. HIBP leaked-password check on signup. Turnstile on OTP + review + classifieds post + signup.
- **Session:** Supabase-managed via generated middleware; no hand-rolled JWT handling.
- **Authorization = server-side only.** Client role reads are for UI hints; every mutation re-checks via `has_role(auth.uid(), 'x')` and `has_business_access(auth.uid(), business_id)` (SECURITY DEFINER). Never use `supabaseAdmin` to *determine* the caller's role.
- **RLS:** every public table has RLS enabled and explicit policies per role. `user_roles` is separate from `profiles`. GRANT block co-located with CREATE TABLE.
- **Input validation:** Zod on server fn input; client-side mirrors for UX only.
- **File upload rules (MVP):** MIME sniff + max size (image 5 MB, doc 10 MB) + max dimensions (4096×4096) + EXIF strip + per-user path prefix + signed short-TTL URLs. Virus scan hook Phase 3.
- **Rate limits** (via `rate_limits` table keyed by `user_id + action` or `ip + action`):

| Action | Limit |
|---|---|
| OTP send | 5 / hour / phone, 20 / day / IP |
| Review create | 3 / day / user |
| Deal claim | 10 / day / user |
| Message send | 30 / hour / user |
| Classifieds post | 5 / day / user |
| Search | 60 / minute / IP |

- **Audit log:** all admin/vendor writes + role changes append to `audit_log` with actor, action, before/after JSON.
- **Secrets:** never in `import.meta.env`, never in client bundle. `LOVABLE_API_KEY` server-side only.
- **CSP + Referrer-Policy + Permissions-Policy** set at root; frame-ancestors `'none'` outside embedded views.
- **PII:** KYC data in a private schema, never selectable by RLS; masked in admin UI by default.

---

## 6. UI Standards

- **Design system:** all color / gradient / shadow / radius / spacing are semantic tokens in `src/styles.css`. Zero hardcoded `text-white`, `bg-black`, `bg-[#...]`, `text-gray-*` in components (lint-enforced).
- **Breakpoints (Tailwind defaults):** `sm 640` `md 768` `lg 1024` `xl 1280`. Design at 390 px first.
- **Typography scale:** `display / h1 / h2 / h3 / body-lg / body / caption / mono`. No arbitrary `text-[19px]`.
- **Icons:** `lucide-react` only. `size-4` default, `size-5` in headers. Icon-only buttons require `aria-label`.
- **Animation:** framer-motion for orchestrated sequences; Tailwind transitions for hover/press. Respect `prefers-reduced-motion`. Default duration 150–200 ms; easing `cubic-bezier(0.2, 0, 0, 1)`.
- **Component reuse rule:** if you're about to create `FooCard`, first check whether `ListingCard` + variant covers it. Duplicate cards are review-blockers.
- **Tap targets ≥ 44×44** on mobile. Primary CTA lives in the thumb zone (bottom 25%).
- **Empty states are prescriptive** — title + one-sentence explanation + primary next action.
- **Trust cluster** (verified badge + rating + review count + activity signal) is a single component reused everywhere.

---

## 7. SEO & AI Search Standards

- **URLs:** lowercase, hyphenated, meaningful, stable. Never rename a slug without a `slug_history` redirect row.
- **Route metadata:** every shareable route defines its own `head()` with unique `title`, `description`, `og:title`, `og:description`. `og:image` ONLY on leaf routes (never `__root`). Twitter card set. Canonical is relative.
- **Schema.org (JSON-LD, one per applicable entity):** `LocalBusiness` on `/b/:slug`, `Offer` on deals, `Restaurant`, `Event`, `JobPosting`, `Product`, `Article`, `BreadcrumbList`, `FAQPage` + `speakable`. Split JSON-LD scripts stream last, not blocking LCP.
- **Answer block rule:** every commercial detail/list route MUST render an `<AnswerBlock>` (plain-English summary paragraph, 40–90 words) above the fold. Enforced by ESLint custom rule.
- **Internal linking contract:**
  - Every business page → its category + neighborhood pages.
  - Every category page → sibling neighborhoods and top merchants.
  - Every neighborhood page → categories represented in it.
- **Sitemaps:** chunked per vertical (`/sitemap.xml` index + `/sitemap-<vertical>.xml`), generated at request time from Postgres, cached 15 min.
- **`robots.txt` + `llms.txt` + `llms-full.txt`** shipped from Day 1. `llms-full.txt` regenerated nightly.
- **Programmatic SEO matrix approved:** `/c/:cat/in/:hood`, `/best/:cat/in/:hood`, `/near/:landmark`, `/:cat/under-:price`, `/:cat/open-now`.
- **Entity hubs:** neighborhoods hub, landmarks hub, cuisines hub (linked from footer + city header).
- **E-E-A-T on blog:** real named authors with `sameAs`, `dateModified` current, in-content citations.

---

## 8. Git & Development Workflow

- **Branch model:** trunk-based. `main` is always releasable. Feature branches: `feat/<scope>-<short-desc>`; fixes: `fix/<scope>-...`; short-lived (<3 days).
- **Commits:** Conventional Commits — `feat(deals): add claim flow`, `fix(auth): rethrow isRedirect`, `chore`, `refactor`, `perf`, `docs`, `test`, `build`. Squash-merge to `main`.
- **PR rules:**
  - Max 400 LOC diff (excluding generated). Larger = split.
  - PR description template: *What / Why / Screenshots / Checklist (§9).*
  - CI must pass: typecheck, lint, unit tests, bundle-size, a11y (axe on Storybook snapshots later).
  - One approver minimum; two for schema migrations or auth changes.
- **ADRs (Architecture Decision Records):** `docs/adr/NNNN-title.md` for any deviation from this rulebook or introduction of a new dependency. Numbered, dated, one page.
- **Migrations:** every schema change is a forward-only migration file, reviewed with GRANT + RLS in the same file. No manual DB edits in prod.
- **Release strategy:** continuous deploy from `main` (preview auto-deployed; production on merge). Feature flags (`feature_flags` table, scoped by city + role) for anything not ready for 100% traffic.
- **Rollback:** database migrations require a rollback plan section in the PR. Feature flags kill risky UI in seconds.

---

## 9. Quality Standards

- **Testing pyramid:**
  - **Unit** (Vitest): all `lib/*` and Zod schemas. Coverage floor 80% for `lib/`.
  - **Integration**: every server fn — happy path + auth-denied + validation-error. Runs against a Cloud test project.
  - **E2E (Playwright)**: critical flows only — signup, claim deal, vendor post deal, admin approve. Runs on PR against preview URL.
  - **No snapshot tests of large trees** (brittle, low signal).
- **Accessibility:** WCAG 2.2 AA. Axe check on every PR-changed route. Keyboard-only traversal for every transactional flow.
- **Lighthouse targets (mobile, throttled):** Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO 100.
- **Performance benchmarks** enforced in CI: bundle budget (§4), image budget, LCP synthetic run.
- **Documentation:** every module has a `README.md` — purpose, public exports, gotchas, ADR links.

---

## Architectural Risks (call out before code)

1. **WhatsApp API vendor lock-in** — pick MSG91 or Gupshup via an adapter interface in `modules/notifications/` from Day 1; both cost/reliability need re-evaluation at 100k msgs/month.
2. **Postgres FTS ceiling** — plan the Meilisearch/Typesense swap trigger explicitly (p95 search > 200 ms sustained, or >500k active listings). Interface abstraction is mandatory now, migration later.
3. **Realtime scale** — Supabase Realtime is fine for chat + order status up to ~10k concurrent; needs sharding review before Phase 4 (q-commerce order tracking).
4. **Cloudflare Worker constraints** — no `child_process`, `sharp`, native binaries. All image ops go through the transformer service, not in-worker.
5. **Multi-city sharding** — every query must include `city_id`. A single-tenant leak now becomes a partitioning nightmare at 3+ cities. Enforce via lint check on server fn queries.
6. **AI cost drift** — cap Lovable AI Gateway spend per feature via server-side quota table (`ai_usage` per user/day). No unbounded LLM loops.
7. **Vendor RLS surface** — `has_business_access()` must be audited every time a new vertical adds a writable table. Include in PR review checklist.
8. **SEO regressions on slug rename** — `slug_history` + 301 middleware must land with the first user-editable slug field, not after.

---

## Engineering Checklist (every PR must pass)

**Architecture**
- [ ] No new dependency without ADR
- [ ] Placed in correct folder per §2; no `src/pages/`, no `react-router-dom`
- [ ] Reused `ListingCard` / `MerchantCard` / `TrustCluster` / `FilterSheet` / `AnswerBlock` where applicable — no duplicate card/filter components
- [ ] Server fn follows `<action>.<entity>.functions.ts` naming, with `.inputValidator(zod)` before `.handler()`
- [ ] `process.env.*` read inside `.handler()`, never at module scope
- [ ] No `*.server.ts` imported from a client-reachable file

**Data & security**
- [ ] Every new `public.*` table: GRANT + RLS + policies in the same migration
- [ ] Every mutation: role check via `has_role` / `has_business_access` inside the handler
- [ ] Every user input: Zod-validated server-side
- [ ] Rate limit applied if action is spammable
- [ ] File upload: MIME + size + dimension + EXIF strip
- [ ] `audit_log` write on admin/vendor mutations
- [ ] No secrets in client bundle; no `VITE_` prefix on server secrets

**Performance**
- [ ] Bundle delta ≤ +10 KB gz for the changed route (justify otherwise)
- [ ] Images sized to budget (hero 60 KB, card 15 KB) with `aspect-*` wrapper
- [ ] Heavy libs dynamic-imported behind `<ClientOnly>` where relevant
- [ ] TanStack Query keys are `[city, entity, id?, filters?]`; mutations invalidate by `predicate`
- [ ] LCP preload set on the leaf route if it owns the hero

**UI & a11y**
- [ ] Only semantic tokens — no `text-white` / `bg-[#...]` / `text-gray-*`
- [ ] Icon-only buttons have `aria-label`
- [ ] Tap targets ≥ 44×44 on mobile
- [ ] Keyboard flow tested; axe passes on the changed route
- [ ] `prefers-reduced-motion` respected

**SEO / AI**
- [ ] Shareable route has unique `head()` (title, desc, og:*, twitter:*, canonical)
- [ ] `og:image` on leaf only, never on `__root`
- [ ] JSON-LD present for applicable entity (LocalBusiness / Offer / FAQPage / Breadcrumb / etc.)
- [ ] `<AnswerBlock>` present on commercial detail/list routes
- [ ] Internal links to category + neighborhood siblings from every merchant page
- [ ] Slug change wired through `slug_history` + 301

**Multi-city**
- [ ] Every new query and RLS policy scoped by `city_id`
- [ ] Composite indexes `(city_id, created_at DESC)` + `(city_id, category_id, status)` present on listable tables

**Quality**
- [ ] Unit tests for new `lib/` and schemas (≥80% for `lib/`)
- [ ] Integration test for new server fn (happy + auth-denied + validation-error)
- [ ] E2E updated if a critical flow changed
- [ ] `README.md` updated in the touched module
- [ ] Feature-flagged if not GA
- [ ] Rollback plan in PR description for schema/auth changes

If any box is unchecked without a written justification in the PR, the PR is blocked. No exceptions during Phase 1.
