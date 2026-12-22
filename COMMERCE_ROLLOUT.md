# Raipur local shopping — first release

This additive shopping module uses the existing merchants, areas, auth, vendor onboarding and admin dashboard. It does not convert directory or demo entries into sellers, invent inventory, or promise delivery times. Existing marketplace listing browsing remains available at /marketplace?tab=listings.

## What's included
- Mobile-first /marketplace with delivery-area filters, 15 category filters, product search, stock-based product cards and a persistent single-store cart.
- Authenticated COD orders, server-side pricing and fee checks, stock locking, request idempotency, seller order management, customer status and pending cancellation.
- Vendor can enable delivery only after approval and choose supported active Raipur areas, set a fee and catalog inventory.
- Super/city admins can manage participating shops in Admin > Marketplace. Shop owners manage their own inventory and orders in Vendor.
- No real customer or seller data is seeded. No online payment, delivery-partner GPS, multi-store checkout or pharmacy/prescription workflow is enabled.

## Release gate
1. Verify GitHub branch syncs with current Lovable project and build passes. Keep the existing project and connected branch; never force push.
2. Apply the additive SQL migration to a staging database first. Run the regression test: `npm install --no-save @electric-sql/pglite && node tests/commerce-sql.mjs`. The test uses isolated fixtures, not production.
3. On staging, sign in as a customer, approved merchant owner, unrelated user and super/city admin. Enable delivery, add a test SKU, place COD, check both dashboards, advance status, cancel a second order, and check inventory and isolation.
4. Review existing merchant and area data, seller consent, fulfillment policies and product eligibility. Disable unlicensed or regulated product transactions; do not activate imported business listings without seller participation.
5. Back up the database, apply the reviewed migration in the actual Supabase/Lovable database, merge ready code, and publish an updated Lovable build only after smoke tests. Verify production checkout with an authorized test store and test buyer.
6. Online payment is a later release after provider onboarding, signed-webhook verification and reconciliation. Separate courier assignment/tracking from seller-managed order status.

The app is intentionally fail-closed when the SQL migration is missing. No Lovable agent message is necessary for this change.
