---
name: Project constitution
description: Permanent, owner-approved rulebook governing philosophy, product values, design, components, coding, DB, performance, security, UI states, SEO, and development discipline for Raipur Deal.
type: constraint
---
# Raipur Deal — Constitution (permanent)

Overrides all future decisions unless the owner explicitly amends it.

## Philosophy
Premium, fast, clean, production-ready local marketplace. Every feature must improve UX. Keep everything simple.

## Product values
Mobile-first · Premium UI · Fast loading · Clean UX · Simple navigation · Scalable architecture · Secure by default.

## Design
Minimal. Consistent spacing, typography, colors. Rounded components, soft shadows, premium feel. Never ship inconsistent UI.

## Components — reuse, never duplicate
Button, Card, Modal, Table, Form, Input, Search, Filter, Badge, Loader. Extend shared primitives instead of creating parallel variants.

## Coding
Clean code. Small components and functions. Reusable logic. No duplicate code. No hardcoded values (use tokens/config/enums).

## Database
Clean relationships. Proper indexes. Soft delete where required. UUID PKs. Audit fields (created_at/updated_at + updated_at trigger). Every public-schema table: CREATE → GRANT → ENABLE RLS → POLICY in the same migration.

## Performance
Optimize images (responsive, lazy, modern formats), queries (indexes, projections), API calls (batch/cache), rendering (memo/split), lazy loading (route + component).

## Security
Auth (Supabase OTP + Google). Authorization via has_role in RLS — never client-side role checks. Zod input validation on every server fn. File validation (type/size/mime). Rate limiting on sensitive endpoints. Never trust client for status/ownership.

## UI states (every page)
Loading · Empty · Error · Success feedback. No blank screens, no silent failures.

## SEO (every public page)
Meta title, meta description, canonical URL, Open Graph, Twitter card, structured data (JSON-LD). Leaf routes own og:image — never __root.

## Development discipline
Never skip testing. Never leave TODOs or unfinished code. Never break existing modules. One module at a time — finish before starting the next.

## Tie-breaker
When uncertain, choose the option that is Simpler · Faster · Easier to maintain · Better for long-term scalability. Quality > speed.
