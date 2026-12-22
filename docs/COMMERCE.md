# Raipur Deal commerce — deployment and validation

The existing directory, classified listings, services, vendor approval and authentication are retained. The new shopping checkout is a single-store order. No demo vendors, products, prices, stock, service zones, couriers, or real payments are created by the migration.

## Database and rollout

1. Back up the target database. Apply `supabase/migrations/20261223000000_raipur_commerce.sql` to a **staging** Supabase project that already has the earlier repository migrations. Verify the migration and role policies there before production. Do not run it against production just to test.
2. In `/commerce-admin`, signed in as `city_admin` or `super_admin`, configure the actual serviceable Raipur pincodes, fees, and estimated delivery time. No coverage is assumed. Grant the dedicated delivery role to verified existing user accounts and assign orders to them.
3. Vendors with approved and published real stores use `/vendor-commerce` to add products/photos, set prices and sellable stock, and enable products. Only positively priced, in-stock, approved products of approved non-demo merchants appear in `/shopping`. Blank/zero price, out-of-stock or disabled products remain hidden. A stock edit based on a stale count is rejected; refresh before saving again.
4. Customers can shop, use `/cart`, sign in at `/checkout`, select an existing owned address, review the server-generated quote, then choose COD or configured prepaid. Order prices, delivery fees, stock and transitions are enforced in PostgreSQL; no browser-provided amount can set the payable total. Each checkout has an idempotency key.
5. Vendor workflow: placed → accepted → packing → ready. Admin assigns an approved delivery partner. Delivery workflow: ready → out for delivery → delivered; COD requires explicit collection confirmation. `/orders` shows progress; not GPS tracking. COD can be cancelled before pickup subject to actor/status restrictions and restores stock once. For paid order cancellations/refunds, settle manually through support and provider dashboard; automatic refunds and marketplace settlement/splits are **not** included. Do not promise refunds without confirming the actual merchant policy.

## Cashfree hosted checkout

Prepaid is disabled until the server has all of these environment values. Do not expose any secret as a `VITE_` variable or commit credentials to GitHub.

- `COMMERCE_CASHFREE_MODE=sandbox` (recommended first; production is an explicit separate deployment decision)
- `CASHFREE_APP_ID` and `CASHFREE_SECRET_KEY`: credentials for the approved merchant account for this business
- `COMMERCE_PUBLIC_ORIGIN`: exact HTTPS origin of the deployment, no path/trailing query string
- Existing `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` on the server; existing browser publishable-key configuration
- Optional `COMMERCE_RECONCILE_SECRET`: at least 32 random characters, server-only; schedule an authenticated POST to `/api/payments/reconcile` every few minutes. This endpoint reconciles at most 25 expired reservations per request. No schedule is automatically created by the code.

Configure the allowed domain and webhook URL `https://YOUR-ORIGIN/api/payments/cashfree` in the Cashfree merchant dashboard. The webhook checks the original body HMAC and obtains order/payment status from Cashfree before marking payment paid. Redirects are not proof of payment. Amount, currency, order ID and captured-success status must match. Duplicate events and requests are idempotent. A pending or ambiguous provider state is held for manual investigation; do not release potentially paid stock based on timeout alone. Admin can reconcile individual outstanding orders; the optional scheduled endpoint is recommended for expiry handling. Provider 404 or configuration changes after a gateway request require investigation instead of assuming payment failure. Configure settlement/merchant terms and refunds separately before production.

## Repeatable verification

Run with Node 24 (or a compatible Node with TS stripping):

```sh
npm ci
npm run build
npx tsc --noEmit
node --test tests/commerce.test.mjs
npm install --prefix /tmp/rdf-pgtest --no-audit --no-fund @electric-sql/pglite@0.3.16
COMMERCE_PGLITE_PATH=/tmp/rdf-pgtest/node_modules/@electric-sql/pglite/dist/index.js node tests/commerce-db.mjs
```

The SQL test builds an isolated PostgreSQL-WASM fixture with the existing auth/table contracts, applies the real commerce migration, and exercises permissions and order transitions. It is not a substitute for running the complete existing migration chain and browser E2E against staging Supabase. The payment unit tests mock Cashfree HTTP responses and verify amount/id/currency, HMAC, expiry and retries: they do not charge real money or authenticate a real Cashfree account.

Complete staging browser tests with separate customer/vendor/courier/admin accounts, a real test pincode, sandbox credentials, and signed webhook delivery. Confirm production checkout stays disabled until these checks and merchant onboarding are completed. Existing account deletion is restricted for users with commerce history; review and implement the business's retention/anonymization policy before production.
