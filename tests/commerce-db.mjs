// Isolated PostgreSQL-WASM integration test. No production database or credentials.
// Install @electric-sql/pglite in a temporary prefix; set COMMERCE_PGLITE_PATH to its dist/index.js.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const modulePath = process.env.COMMERCE_PGLITE_PATH;
if (!modulePath)
  throw new Error(
    "Set COMMERCE_PGLITE_PATH to the locally installed @electric-sql/pglite dist/index.js",
  );
const { PGlite } = await import(pathToFileURL(modulePath).href);
const db = new PGlite();
const customer = "00000000-0000-4000-8000-000000000001",
  vendor = "00000000-0000-4000-8000-000000000002",
  courier = "00000000-0000-4000-8000-000000000003",
  admin = "00000000-0000-4000-8000-000000000004",
  stranger = "00000000-0000-4000-8000-000000000005";
const store = "00000000-0000-4000-8000-000000000010",
  otherStore = "00000000-0000-4000-8000-000000000011",
  address = "00000000-0000-4000-8000-000000000020",
  otherAddress = "00000000-0000-4000-8000-000000000021";
const role = async (user) => {
  await db.exec("RESET ROLE");
  await db.exec("SET ROLE authenticated");
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [user]);
};
const superuser = async () => {
  await db.exec("RESET ROLE");
};
const scalar = async (sql, params = []) =>
  Object.values((await db.query(sql, params)).rows[0] ?? {})[0];
let pass = 0;
const check = (label) => {
  pass++;
  console.log("PASS " + label);
};
try {
  await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
CREATE TYPE public.app_role AS ENUM('customer','vendor_owner','delivery','city_admin','super_admin');
CREATE TYPE public.merchant_status AS ENUM('approved','pending','rejected','suspended');
CREATE TYPE public.listing_type AS ENUM('product','service');
CREATE TABLE public.profiles(id uuid PRIMARY KEY REFERENCES auth.users(id),full_name text);
CREATE TABLE public.user_roles(user_id uuid REFERENCES auth.users(id),role public.app_role,UNIQUE(user_id,role));
CREATE FUNCTION public.has_role(uid uuid, r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role=r) $$;
CREATE FUNCTION public.tg_touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN NEW.updated_at=now(); RETURN NEW; END;$$;
CREATE TABLE public.categories(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text);
CREATE TABLE public.areas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text);
CREATE TABLE public.merchants(id uuid PRIMARY KEY,owner_user_id uuid REFERENCES auth.users(id),name text,status public.merchant_status NOT NULL DEFAULT 'approved',is_published boolean NOT NULL DEFAULT true,deleted_at timestamptz,is_demo boolean NOT NULL DEFAULT false,category_id uuid REFERENCES public.categories(id),area_id uuid REFERENCES public.areas(id));
CREATE TABLE public.listings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),merchant_id uuid REFERENCES public.merchants(id),slug text UNIQUE,title text,type public.listing_type,category_id uuid,area_id uuid,price numeric(12,2),price_unit text,currency text DEFAULT 'INR',status public.merchant_status DEFAULT 'approved',is_published boolean DEFAULT true,is_demo boolean DEFAULT false,cover_image_url text,deleted_at timestamptz,is_featured boolean DEFAULT false,updated_at timestamptz DEFAULT now());
CREATE TABLE public.addresses(id uuid PRIMARY KEY,user_id uuid REFERENCES auth.users(id),recipient_name text,phone text,line1 text,line2 text,area text,city text,state text,pincode text,landmark text);
GRANT SELECT ON public.listings,public.merchants,public.categories,public.areas TO anon,authenticated;
`);
  for (const [id, name] of [
    [customer, "Test Customer"],
    [vendor, "Test Vendor"],
    [courier, "Test Courier"],
    [admin, "Test Admin"],
    [stranger, "Test Stranger"],
  ]) {
    await db.query("INSERT INTO auth.users VALUES($1)", [id]);
    await db.query("INSERT INTO public.profiles VALUES($1,$2)", [id, name]);
  }
  await db.query(
    "INSERT INTO public.user_roles VALUES($1,'city_admin'),($2,'vendor_owner'),($3,'customer')",
    [admin, vendor, customer],
  );
  await db.query(
    "INSERT INTO public.merchants(id,owner_user_id,name) VALUES($1,$2,$3),($4,$5,$6)",
    [store, vendor, "Test Shop", otherStore, stranger, "Other Shop"],
  );
  await db.query(
    "INSERT INTO public.addresses(id,user_id,recipient_name,phone,line1,city,state,pincode) VALUES($1,$2,'Test','9999999999','Test address','Raipur','CG','492001'),($3,$4,'Another','9999999999','Other address','Raipur','CG','492001')",
    [address, customer, otherAddress, stranger],
  );
  await db.exec(
    await readFile(
      new URL("../supabase/migrations/20261223000000_raipur_commerce.sql", import.meta.url),
      "utf8",
    ),
  );
  check("migration applies and procedures compile");
  await role(admin);
  await db.query("SELECT public.commerce_save_zone('492001','Test Zone',2500,45,true)");
  await db.query("SELECT public.commerce_set_delivery_role($1,true)", [courier]);
  assert.equal(await scalar("SELECT count(*) FROM public.commerce_couriers()"), 1);
  check("admin creates service zone and enrols delivery account");
  await role(vendor);
  const product = await scalar(
    "SELECT public.commerce_save_product($1,null,'Test product',10000,'item',10,true,null)",
    [store],
  );
  const unpriced = await scalar(
    "SELECT public.commerce_save_product($1,null,'Unpriced product',0,'item',10,true,null)",
    [store],
  );
  await scalar(
    "SELECT public.commerce_save_product($1,null,'Out of stock',10000,'item',0,true,null)",
    [store],
  );
  await assert.rejects(
    db.query("SELECT public.commerce_save_product($1,null,'Not owned',100,'each',1,true,null)", [
      otherStore,
    ]),
    /not owned/i,
  );
  check("only store owner can manage products");
  await role(stranger);
  const product2 = await scalar(
    "SELECT public.commerce_save_product($1,null,'Other product',2000,'unit',10,true,null)",
    [otherStore],
  );
  await assert.rejects(
    db.query("SELECT public.commerce_save_product($1,$2,'Not owned',100,'each',1,true,null,10)", [
      otherStore,
      product,
    ]),
    /Product not found/i,
  );
  await role(vendor);
  await assert.rejects(
    db.query("SELECT public.commerce_save_product($1,$2,'Stale',100,'each',9,true,null,9)", [
      store,
      product,
    ]),
    /Stock changed/i,
  );
  check("cross-vendor edits and stale inventory writes are rejected");
  await superuser();
  await db.exec("SET ROLE anon");
  await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
  const catalogue = (await db.query("SELECT id FROM public.commerce_catalog('',null,0,48)")).rows;
  assert.deepEqual(new Set(catalogue.map((x) => x.id)), new Set([product, product2]));
  assert.deepEqual(
    (await db.query("SELECT id FROM public.commerce_catalog('',null,0,1,$1)", [product])).rows,
    [{ id: product }],
  );
  assert.equal(await scalar("SELECT count(*) FROM public.commerce_zones"), 1);
  check("anonymous shopping hides unpriced and unavailable products");
  await role(customer);
  const lines = JSON.stringify([{ id: product, qty: 2 }]);
  const quote = await scalar("SELECT public.commerce_quote($1,$2::jsonb)", [address, lines]);
  assert.equal(quote.total_paise, 22500);
  assert.equal(quote.eta_minutes, 45);
  await assert.rejects(
    db.query("SELECT public.commerce_quote($1,$2::jsonb)", [otherAddress, lines]),
    /saved delivery address/i,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_quote($1,$2::jsonb)", [
      address,
      JSON.stringify([
        { id: product, qty: 1 },
        { id: product2, qty: 1 },
      ]),
    ]),
    /one store/i,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_quote($1,$2::jsonb)", [
      address,
      JSON.stringify([{ id: product, qty: 11 }]),
    ]),
    /stock/i,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_quote($1,$2::jsonb)", [
      address,
      JSON.stringify([{ id: unpriced, qty: 1 }]),
    ]),
    /unavailable/i,
  );
  check("quote validates address ownership, one store, stock and prices");
  const key = "00000000-0000-4000-8000-000000000030";
  await assert.rejects(
    db.query("SELECT public.commerce_place_order($1,$2::jsonb,'cod',$3,1)", [address, lines, key]),
    /price or delivery fee changed/i,
  );
  const oid = await scalar("SELECT public.commerce_place_order($1,$2::jsonb,'cod',$3,22500)", [
    address,
    lines,
    key,
  ]);
  assert.equal(
    await scalar("SELECT public.commerce_place_order($1,$2::jsonb,'cod',$3,22500)", [
      address,
      lines,
      key,
    ]),
    oid,
  );
  assert.equal(
    await scalar("SELECT stock_qty FROM public.commerce_inventory WHERE listing_id=$1", [product]),
    8,
  );
  check("COD uses database total, reserves stock once, retry is idempotent");
  await assert.rejects(
    db.query("UPDATE public.commerce_orders SET payment_status='paid' WHERE id=$1", [oid]),
    /permission denied/i,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_reconcile_payment($1,true,false,false)", [oid]),
    /permission denied/i,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_transition($1,'delivered',true)", [oid]),
    /cannot move/i,
  );
  check("customer cannot forge payment or mark delivery");
  await role(stranger);
  assert.equal(await scalar("SELECT count(*) FROM public.commerce_orders WHERE id=$1", [oid]), 0);
  await assert.rejects(
    db.query("SELECT public.commerce_transition($1,'accepted',false)", [oid]),
    /not permitted/i,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_assign($1,$2)", [oid, courier]),
    /admin required/i,
  );
  check("unrelated accounts cannot view, accept or assign order");
  await role(vendor);
  assert.equal(await scalar("SELECT count(*) FROM public.commerce_orders WHERE id=$1", [oid]), 1);
  for (const state of ["accepted", "packing", "ready"])
    await scalar("SELECT public.commerce_transition($1,$2,false)", [oid, state]);
  check("vendor accepts, packs and marks ready");
  await role(admin);
  await db.query("SELECT public.commerce_assign($1,$2)", [oid, courier]);
  await role(courier);
  assert.equal(await scalar("SELECT count(*) FROM public.commerce_orders WHERE id=$1", [oid]), 1);
  await scalar("SELECT public.commerce_transition($1,'out_for_delivery',false)", [oid]);
  await assert.rejects(
    db.query("SELECT public.commerce_transition($1,'delivered',false)", [oid]),
    /cannot move/i,
  );
  await scalar("SELECT public.commerce_transition($1,'delivered',true)", [oid]);
  assert.equal(
    await scalar("SELECT payment_status FROM public.commerce_orders WHERE id=$1", [oid]),
    "cod_collected",
  );
  check("assigned courier performs delivery and explicitly confirms COD collection");
  await role(customer);
  const cancelId = await scalar("SELECT public.commerce_place_order($1,$2::jsonb,'cod',$3,22500)", [
    address,
    lines,
    "00000000-0000-4000-8000-000000000031",
  ]);
  await scalar("SELECT public.commerce_transition($1,'cancelled',false)", [cancelId]);
  await scalar("SELECT public.commerce_transition($1,'cancelled',false)", [cancelId]);
  assert.equal(
    await scalar("SELECT stock_qty FROM public.commerce_inventory WHERE listing_id=$1", [product]),
    8,
  );
  check("COD cancellation restores stock exactly once");
  const paidId = await scalar(
    "SELECT public.commerce_place_order($1,$2::jsonb,'prepaid',$3,22500)",
    [address, lines, "00000000-0000-4000-8000-000000000032"],
  );
  assert.equal(
    await scalar("SELECT status FROM public.commerce_orders WHERE id=$1", [paidId]),
    "awaiting_payment",
  );
  await role(vendor);
  assert.equal(
    await scalar("SELECT count(*) FROM public.commerce_orders WHERE id=$1", [paidId]),
    0,
  );
  await assert.rejects(
    db.query("SELECT public.commerce_transition($1,'accepted',false)", [paidId]),
    /cannot move/i,
  );
  await superuser();
  await db.exec("SET ROLE service_role");
  await db.query("SELECT public.commerce_start_payment($1,'sandbox')", [paidId]);
  await scalar("SELECT public.commerce_reconcile_payment($1,true,false,false)", [paidId]);
  await scalar("SELECT public.commerce_reconcile_payment($1,true,false,false)", [paidId]);
  await role(vendor);
  assert.equal(
    await scalar("SELECT payment_status FROM public.commerce_orders WHERE id=$1", [paidId]),
    "paid",
  );
  check(
    "prepaid does not enter fulfillment before trusted verification, duplicate reconciliation is safe",
  );
  await role(customer);
  const expireId = await scalar(
    "SELECT public.commerce_place_order($1,$2::jsonb,'prepaid',$3,22500)",
    [address, lines, "00000000-0000-4000-8000-000000000033"],
  );
  await superuser();
  await db.query(
    "UPDATE public.commerce_orders SET expires_at=now()-interval '1 minute' WHERE id=$1",
    [expireId],
  );
  await db.exec("SET ROLE service_role");
  await scalar("SELECT public.commerce_reconcile_payment($1,false,true,true)", [expireId]);
  await scalar("SELECT public.commerce_reconcile_payment($1,false,true,true)", [expireId]);
  await role(customer);
  assert.equal(
    await scalar("SELECT status FROM public.commerce_orders WHERE id=$1", [expireId]),
    "cancelled",
  );
  assert.equal(
    await scalar("SELECT stock_qty FROM public.commerce_inventory WHERE listing_id=$1", [product]),
    6,
  );
  check("expired unpaid reservation releases stock once");
  console.log(`Completed ${pass} PostgreSQL commerce integration checks.`);
} finally {
  await db.close();
}
