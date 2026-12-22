-- Transactional local-store commerce. No demo prices, stock, or service zones are seeded.
CREATE TABLE public.commerce_inventory (
  listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.commerce_zones (
  pincode text PRIMARY KEY CHECK (pincode ~ '^[0-9]{6}$'),
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 100),
  fee_paise integer NOT NULL CHECK (fee_paise BETWEEN 0 AND 100000),
  active boolean NOT NULL DEFAULT false,
  eta_minutes integer NOT NULL CHECK (eta_minutes BETWEEN 10 AND 1440)
);
CREATE TABLE public.commerce_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE RESTRICT,
  merchant_name text NOT NULL,
  address_id uuid REFERENCES public.addresses(id) ON DELETE SET NULL,
  address_snapshot jsonb NOT NULL,
  checkout_key uuid NOT NULL,
  checkout_items jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('awaiting_payment','placed','accepted','packing','ready','out_for_delivery','delivered','cancelled')),
  payment_method text NOT NULL CHECK (payment_method IN ('cod','prepaid')),
  payment_status text NOT NULL CHECK (payment_status IN ('pending','paid','cod_due','cod_collected','expired','cancelled')),
  subtotal_paise bigint NOT NULL CHECK (subtotal_paise > 0),
  delivery_paise integer NOT NULL CHECK (delivery_paise >= 0),
  total_paise bigint GENERATED ALWAYS AS (subtotal_paise + delivery_paise) STORED,
  courier_id uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  expires_at timestamptz,
  gateway_started_at timestamptz,
  gateway_mode text CHECK (gateway_mode IN ('sandbox','production')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, checkout_key),
  CHECK ((payment_method='cod' AND payment_status IN ('cod_due','cod_collected','cancelled')) OR
    (payment_method='prepaid' AND payment_status IN ('pending','paid','expired'))),
  CHECK (status <> 'awaiting_payment' OR (payment_method='prepaid' AND payment_status='pending')),
  CHECK (status <> 'delivered' OR payment_status IN ('paid','cod_collected'))
);
CREATE TABLE public.commerce_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.commerce_orders(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  title text NOT NULL,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  unit_price_paise bigint NOT NULL CHECK(unit_price_paise > 0),
  UNIQUE(order_id, listing_id)
);
CREATE TABLE public.commerce_order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.commerce_orders(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX commerce_orders_customer ON public.commerce_orders(customer_id, created_at DESC);
CREATE INDEX commerce_orders_vendor ON public.commerce_orders(merchant_id, created_at DESC);
CREATE INDEX commerce_orders_courier ON public.commerce_orders(courier_id, created_at DESC);
CREATE INDEX commerce_orders_pending ON public.commerce_orders(expires_at) WHERE status='awaiting_payment';
CREATE INDEX commerce_events_order ON public.commerce_order_events(order_id, created_at);
ALTER TABLE public.commerce_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_order_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.commerce_inventory, public.commerce_zones, public.commerce_orders, public.commerce_order_items, public.commerce_order_events FROM public, anon, authenticated;
GRANT SELECT ON public.commerce_inventory, public.commerce_zones TO anon, authenticated;
GRANT SELECT ON public.commerce_orders, public.commerce_order_items, public.commerce_order_events TO authenticated;
GRANT ALL ON public.commerce_inventory, public.commerce_zones, public.commerce_orders, public.commerce_order_items, public.commerce_order_events TO service_role;
CREATE FUNCTION public.commerce_admin(uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT public.has_role(uid,'super_admin'::public.app_role) OR public.has_role(uid,'city_admin'::public.app_role)
$$;
REVOKE ALL ON FUNCTION public.commerce_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.commerce_admin(uuid) TO authenticated, service_role;
CREATE POLICY commerce_inventory_read ON public.commerce_inventory FOR SELECT USING (
  EXISTS(SELECT 1 FROM public.listings l JOIN public.merchants m ON m.id=l.merchant_id
    WHERE l.id=listing_id AND (m.owner_user_id=auth.uid() OR (l.type='product' AND l.status='approved' AND l.is_published AND l.deleted_at IS NULL AND m.status='approved' AND m.is_published AND m.deleted_at IS NULL AND NOT l.is_demo AND NOT m.is_demo AND l.price>0 AND enabled)))
);
CREATE POLICY commerce_zones_read ON public.commerce_zones FOR SELECT USING (active);
CREATE POLICY commerce_zones_admin_read ON public.commerce_zones FOR SELECT TO authenticated USING (public.commerce_admin(auth.uid()));
CREATE POLICY commerce_orders_read ON public.commerce_orders FOR SELECT TO authenticated USING (
  customer_id=auth.uid() OR public.commerce_admin(auth.uid()) OR
  (courier_id=auth.uid() AND public.has_role(auth.uid(),'delivery')) OR
  (status <> 'awaiting_payment' AND payment_status <> 'expired' AND EXISTS(SELECT 1 FROM public.merchants m WHERE m.id=merchant_id AND m.owner_user_id=auth.uid()))
);
CREATE POLICY commerce_items_read ON public.commerce_order_items FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.commerce_orders o WHERE o.id=order_id));
CREATE POLICY commerce_events_read ON public.commerce_order_events FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.commerce_orders o WHERE o.id=order_id));
CREATE TRIGGER commerce_orders_touch BEFORE UPDATE ON public.commerce_orders FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
CREATE TRIGGER commerce_inventory_touch BEFORE UPDATE ON public.commerce_inventory FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- Public catalogue exposes only explicitly enabled, priced, in-stock products of real approved vendors.
CREATE FUNCTION public.commerce_catalog(p_search text DEFAULT '', p_merchant uuid DEFAULT NULL, p_offset integer DEFAULT 0, p_limit integer DEFAULT 48, p_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid, merchant_id uuid, merchant_name text, title text, price_paise bigint, price_unit text, cover_image_url text, category text, area text, stock_qty integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT l.id, m.id, m.name, l.title, (l.price*100)::bigint, l.price_unit, l.cover_image_url, c.name, a.name, i.stock_qty
  FROM public.commerce_inventory i JOIN public.listings l ON l.id=i.listing_id JOIN public.merchants m ON m.id=l.merchant_id
  LEFT JOIN public.categories c ON c.id=l.category_id LEFT JOIN public.areas a ON a.id=m.area_id
  WHERE i.enabled AND i.stock_qty>0 AND l.type='product' AND l.status='approved' AND l.is_published AND l.deleted_at IS NULL
    AND l.currency='INR' AND l.price>0 AND NOT l.is_demo AND m.status='approved' AND m.is_published AND m.deleted_at IS NULL AND NOT m.is_demo
    AND (p_merchant IS NULL OR m.id=p_merchant) AND (p_id IS NULL OR l.id=p_id)
    AND (coalesce(p_search,'')='' OR strpos(lower(l.title||' '||m.name||' '||coalesce(c.name,'')), lower(left(p_search,80)))>0)
  ORDER BY l.is_featured DESC,l.updated_at DESC,l.id OFFSET greatest(0,p_offset) LIMIT least(100,greatest(1,p_limit));
$$;
REVOKE ALL ON FUNCTION public.commerce_catalog(text,uuid,integer,integer,uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.commerce_catalog(text,uuid,integer,integer,uuid) TO anon, authenticated;

-- Owner can manage sellable stock and catalogue; moderation remains enforced for new products.
CREATE FUNCTION public.commerce_save_product(p_merchant uuid, p_listing uuid, p_title text, p_price_paise bigint, p_unit text, p_stock integer, p_enabled boolean, p_image text DEFAULT NULL, p_expected_stock integer DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE m public.merchants; lid uuid; current_stock integer;
BEGIN
  SELECT * INTO m FROM public.merchants WHERE id=p_merchant AND owner_user_id=auth.uid() AND status='approved' AND is_published AND deleted_at IS NULL AND NOT is_demo;
  IF NOT FOUND THEN RAISE EXCEPTION 'Merchant not approved or not owned'; END IF;
  IF p_title IS NULL OR length(trim(p_title)) NOT BETWEEN 2 AND 120 OR p_price_paise IS NULL OR p_price_paise NOT BETWEEN 0 AND 100000000 OR p_stock IS NULL OR p_stock NOT BETWEEN 0 AND 1000000 OR p_enabled IS NULL OR length(coalesce(p_unit,''))>40 OR (p_image IS NOT NULL AND (length(p_image)>1500 OR p_image !~ '^https://')) THEN RAISE EXCEPTION 'Invalid product details'; END IF;
  IF p_listing IS NULL THEN
    INSERT INTO public.listings(merchant_id, slug, title, type, category_id, area_id, price, price_unit, currency, status, is_published, is_demo, cover_image_url)
    VALUES(m.id,'product-'||gen_random_uuid()::text,trim(p_title),'product',m.category_id,m.area_id,nullif(p_price_paise,0)/100.0,nullif(trim(p_unit),''),'INR','approved',true,false,nullif(p_image,'')) RETURNING id INTO lid;
  ELSE
    IF NOT EXISTS(SELECT 1 FROM public.listings WHERE id=p_listing AND merchant_id=m.id AND type='product' AND deleted_at IS NULL AND NOT is_demo) THEN RAISE EXCEPTION 'Product not found'; END IF;
    -- Reject stale edits after a concurrent sale; the vendor must reload current stock.
    SELECT stock_qty INTO current_stock FROM public.commerce_inventory WHERE listing_id=p_listing FOR UPDATE;
    IF current_stock IS DISTINCT FROM p_expected_stock THEN RAISE EXCEPTION 'Stock changed since you opened this product; refresh and try again'; END IF;
    UPDATE public.listings SET title=trim(p_title),price=nullif(p_price_paise,0)/100.0,price_unit=nullif(trim(p_unit),''),cover_image_url=nullif(p_image,'')
    WHERE id=p_listing AND merchant_id=m.id AND type='product' AND deleted_at IS NULL AND NOT is_demo RETURNING id INTO lid;
    IF lid IS NULL THEN RAISE EXCEPTION 'Product not found'; END IF;
  END IF;
  INSERT INTO public.commerce_inventory(listing_id,stock_qty,enabled) VALUES(lid,p_stock,p_enabled AND p_price_paise>0)
    ON CONFLICT(listing_id) DO UPDATE SET stock_qty=excluded.stock_qty, enabled=excluded.enabled;
  RETURN lid;
END $$;
REVOKE ALL ON FUNCTION public.commerce_save_product(uuid,uuid,text,bigint,text,integer,boolean,text,integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_save_product(uuid,uuid,text,bigint,text,integer,boolean,text,integer) TO authenticated;

-- Canonical cart validation. All totals come from the database, never from the browser.
CREATE FUNCTION public.commerce_quote(p_address uuid, p_items jsonb) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE adr public.addresses; zone public.commerce_zones; lines jsonb; n integer; merchant_count integer; mid uuid; mname text; total bigint;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO adr FROM public.addresses WHERE id=p_address AND user_id=auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Choose your saved delivery address'; END IF;
  IF regexp_replace(coalesce(adr.phone,''),'[^0-9]','','g') !~ '^(91)?[0-9]{10}$' THEN RAISE EXCEPTION 'Choose a valid 10-digit Indian delivery phone number'; END IF;
  SELECT * INTO zone FROM public.commerce_zones WHERE pincode=adr.pincode AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Delivery is not available at this pincode'; END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items)<>'array' THEN RAISE EXCEPTION 'Invalid cart'; END IF;
  IF jsonb_array_length(p_items) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Cart must contain 1 to 40 distinct items'; END IF;
  IF EXISTS(SELECT 1 FROM jsonb_to_recordset(p_items) AS x(id uuid, qty integer) WHERE id IS NULL OR qty IS NULL OR qty NOT BETWEEN 1 AND 99) THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
  IF (SELECT count(DISTINCT id) FROM jsonb_to_recordset(p_items) AS x(id uuid,qty integer))<>jsonb_array_length(p_items) THEN RAISE EXCEPTION 'Duplicate cart item'; END IF;
  SELECT count(*),count(DISTINCT m.id),min(m.id::text)::uuid,min(m.name),sum((l.price*100)::bigint*x.qty),jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,'qty',x.qty,'unit_price_paise',(l.price*100)::bigint) ORDER BY l.id)
    INTO n,merchant_count,mid,mname,total,lines
  FROM jsonb_to_recordset(p_items) AS x(id uuid,qty integer) JOIN public.commerce_inventory i ON i.listing_id=x.id JOIN public.listings l ON l.id=x.id JOIN public.merchants m ON m.id=l.merchant_id
  WHERE i.enabled AND i.stock_qty>=x.qty AND l.type='product' AND l.status='approved' AND l.is_published AND l.deleted_at IS NULL AND l.currency='INR' AND l.price>0 AND NOT l.is_demo AND m.status='approved' AND m.is_published AND m.deleted_at IS NULL AND NOT m.is_demo;
  IF n<>jsonb_array_length(p_items) THEN RAISE EXCEPTION 'One or more products are unavailable or have insufficient stock'; END IF;
  IF merchant_count<>1 THEN RAISE EXCEPTION 'Checkout accepts one store per order'; END IF;
  IF total IS NULL OR total+zone.fee_paise>100000000 THEN RAISE EXCEPTION 'Order amount exceeds supported limit'; END IF;
  RETURN jsonb_build_object('merchant_id',mid,'merchant_name',mname,'items',lines,'subtotal_paise',total,'delivery_paise',zone.fee_paise,'total_paise',total+zone.fee_paise,'eta_minutes',zone.eta_minutes);
END $$;
REVOKE ALL ON FUNCTION public.commerce_quote(uuid,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_quote(uuid,jsonb) TO authenticated;

CREATE FUNCTION public.commerce_place_order(p_address uuid, p_items jsonb,p_method text,p_key uuid,p_expected_total bigint) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE q jsonb; adr public.addresses; oid uuid; old public.commerce_orders; normalized jsonb;
BEGIN
  IF auth.uid() IS NULL OR p_key IS NULL OR p_address IS NULL OR p_method IS NULL OR p_method NOT IN ('cod','prepaid') OR p_expected_total IS NULL THEN RAISE EXCEPTION 'Invalid checkout'; END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items)<>'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 40 THEN RAISE EXCEPTION 'Invalid cart'; END IF;
  SELECT jsonb_agg(jsonb_build_object('id',id,'qty',qty) ORDER BY id) INTO normalized FROM jsonb_to_recordset(p_items) AS x(id uuid,qty integer);
  PERFORM pg_advisory_xact_lock(hashtextextended('commerce-checkout:'||auth.uid()::text,0));
  SELECT * INTO old FROM public.commerce_orders WHERE customer_id=auth.uid() AND checkout_key=p_key;
  IF FOUND THEN
    IF old.checkout_items IS DISTINCT FROM normalized OR old.address_id IS DISTINCT FROM p_address OR old.payment_method<>p_method OR old.total_paise<>p_expected_total THEN RAISE EXCEPTION 'Checkout attempt already used for a different order'; END IF;
    RETURN old.id;
  END IF;
  IF p_method='prepaid' AND EXISTS(SELECT 1 FROM public.commerce_orders WHERE customer_id=auth.uid() AND status='awaiting_payment') THEN RAISE EXCEPTION 'Complete or reconcile your existing prepaid order first'; END IF;
  IF (SELECT count(*) FROM public.commerce_orders WHERE customer_id=auth.uid() AND status IN ('awaiting_payment','placed','accepted','packing','ready','out_for_delivery'))>=5 THEN RAISE EXCEPTION 'Complete your active orders before creating another'; END IF;
  -- Consistent lock order; vendor stock changes and concurrent orders cannot oversell.
  PERFORM i.listing_id FROM public.commerce_inventory i JOIN public.listings l ON l.id=i.listing_id
    JOIN jsonb_to_recordset(normalized) AS x(id uuid,qty integer) ON x.id=i.listing_id ORDER BY i.listing_id FOR UPDATE OF i,l;
  SELECT * INTO adr FROM public.addresses WHERE id=p_address AND user_id=auth.uid() FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Address not found'; END IF;
  PERFORM 1 FROM public.commerce_zones WHERE pincode=adr.pincode FOR SHARE;
  q:=public.commerce_quote(p_address,normalized);
  IF (q->>'total_paise')::bigint <> p_expected_total THEN RAISE EXCEPTION 'Price or delivery fee changed; refresh your cart'; END IF;
  IF p_method='prepaid' AND p_expected_total<100 THEN RAISE EXCEPTION 'Prepaid orders must total at least 1 INR'; END IF;
  INSERT INTO public.commerce_orders(customer_id,merchant_id,merchant_name,address_id,address_snapshot,checkout_key,checkout_items,status,payment_method,payment_status,subtotal_paise,delivery_paise,expires_at)
  VALUES(auth.uid(),(q->>'merchant_id')::uuid,q->>'merchant_name',adr.id,jsonb_build_object('recipient_name',adr.recipient_name,'phone',adr.phone,'line1',adr.line1,'line2',adr.line2,'area',adr.area,'city',adr.city,'state',adr.state,'pincode',adr.pincode,'landmark',adr.landmark),p_key,normalized,CASE WHEN p_method='cod' THEN 'placed' ELSE 'awaiting_payment' END,p_method,CASE WHEN p_method='cod' THEN 'cod_due' ELSE 'pending' END,(q->>'subtotal_paise')::bigint,(q->>'delivery_paise')::integer,CASE WHEN p_method='prepaid' THEN now()+interval '30 minutes' END) RETURNING id INTO oid;
  INSERT INTO public.commerce_order_items(order_id,listing_id,title,quantity,unit_price_paise)
    SELECT oid,id,title,qty,unit_price_paise FROM jsonb_to_recordset(q->'items') AS x(id uuid,title text,qty integer,unit_price_paise bigint);
  UPDATE public.commerce_inventory i SET stock_qty=i.stock_qty-x.qty FROM jsonb_to_recordset(normalized) AS x(id uuid,qty integer) WHERE i.listing_id=x.id;
  INSERT INTO public.commerce_order_events(order_id,actor_id,status) VALUES(oid,auth.uid(),CASE WHEN p_method='cod' THEN 'placed' ELSE 'awaiting_payment' END);
  RETURN oid;
END $$;
REVOKE ALL ON FUNCTION public.commerce_place_order(uuid,jsonb,text,uuid,bigint) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_place_order(uuid,jsonb,text,uuid,bigint) TO authenticated;

-- Payment initiation is recorded before any provider request. Expiry without a provider request is safe to release.
CREATE FUNCTION public.commerce_start_payment(p_order uuid,p_mode text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  UPDATE public.commerce_orders SET gateway_started_at=coalesce(gateway_started_at,now()),gateway_mode=coalesce(gateway_mode,p_mode)
    WHERE id=p_order AND status='awaiting_payment' AND payment_method='prepaid' AND expires_at>now() AND p_mode IN ('sandbox','production') AND (gateway_mode IS NULL OR gateway_mode=p_mode);
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment is no longer available or gateway environment changed'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.commerce_start_payment(uuid,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_start_payment(uuid,text) TO service_role;
-- Payment state can only be changed by server code after gateway verification.
CREATE FUNCTION public.commerce_reconcile_payment(p_order uuid,p_paid boolean,p_terminal_unpaid boolean,p_require_unstarted boolean) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.commerce_orders; next_status text;
BEGIN
  SELECT * INTO o FROM public.commerce_orders WHERE id=p_order FOR UPDATE;
  IF NOT FOUND OR o.payment_method<>'prepaid' THEN RAISE EXCEPTION 'Payment order not found'; END IF;
  IF o.status<>'awaiting_payment' THEN RETURN o.status; END IF;
  IF p_paid THEN
    UPDATE public.commerce_orders SET status='placed',payment_status='paid' WHERE id=o.id;
    next_status:='placed';
  ELSIF p_terminal_unpaid AND now() >= o.expires_at AND (NOT p_require_unstarted OR o.gateway_started_at IS NULL) THEN
    UPDATE public.commerce_inventory i SET stock_qty=i.stock_qty+oi.quantity FROM public.commerce_order_items oi WHERE oi.order_id=o.id AND i.listing_id=oi.listing_id;
    UPDATE public.commerce_orders SET status='cancelled',payment_status='expired' WHERE id=o.id;
    next_status:='cancelled';
  ELSE RETURN o.status;
  END IF;
  INSERT INTO public.commerce_order_events(order_id,status) VALUES(o.id,next_status);
  RETURN next_status;
END $$;
REVOKE ALL ON FUNCTION public.commerce_reconcile_payment(uuid,boolean,boolean,boolean) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_reconcile_payment(uuid,boolean,boolean,boolean) TO service_role;

CREATE FUNCTION public.commerce_transition(p_order uuid,p_next text,p_cod_collected boolean DEFAULT false) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE o public.commerce_orders; vendor boolean; admin boolean; courier boolean; customer boolean;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO o FROM public.commerce_orders WHERE id=p_order FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  SELECT EXISTS(SELECT 1 FROM public.merchants WHERE id=o.merchant_id AND owner_user_id=auth.uid()) INTO vendor;
  admin:=public.commerce_admin(auth.uid()); courier:=coalesce(o.courier_id=auth.uid(),false) AND public.has_role(auth.uid(),'delivery'); customer:=o.customer_id=auth.uid();
  IF NOT (vendor OR admin OR courier OR customer) THEN RAISE EXCEPTION 'Not permitted'; END IF;
  IF o.status=p_next THEN RETURN o.status; END IF;
  IF p_next='cancelled' AND o.payment_method='cod' AND o.payment_status='cod_due' AND ((customer AND o.status='placed') OR ((vendor OR admin) AND o.status IN ('placed','accepted','packing','ready'))) THEN
    UPDATE public.commerce_inventory i SET stock_qty=i.stock_qty+oi.quantity FROM public.commerce_order_items oi WHERE oi.order_id=o.id AND i.listing_id=oi.listing_id;
    UPDATE public.commerce_orders SET status='cancelled',payment_status='cancelled' WHERE id=o.id;
  ELSIF (vendor OR admin) AND ((o.status='placed' AND p_next='accepted') OR (o.status='accepted' AND p_next='packing') OR (o.status='packing' AND p_next='ready')) AND o.payment_status IN ('paid','cod_due') THEN
    UPDATE public.commerce_orders SET status=p_next WHERE id=o.id;
  ELSIF courier AND o.status='ready' AND p_next='out_for_delivery' THEN
    UPDATE public.commerce_orders SET status=p_next WHERE id=o.id;
  ELSIF courier AND o.status='out_for_delivery' AND p_next='delivered' AND (o.payment_status='paid' OR (o.payment_status='cod_due' AND p_cod_collected IS TRUE)) THEN
    UPDATE public.commerce_orders SET status=p_next,payment_status=CASE WHEN payment_method='cod' THEN 'cod_collected' ELSE payment_status END WHERE id=o.id;
  ELSE RAISE EXCEPTION 'This order cannot move to the requested status'; END IF;
  INSERT INTO public.commerce_order_events(order_id,actor_id,status) VALUES(o.id,auth.uid(),p_next);
  RETURN p_next;
END $$;
REVOKE ALL ON FUNCTION public.commerce_transition(uuid,text,boolean) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_transition(uuid,text,boolean) TO authenticated;
CREATE FUNCTION public.commerce_assign(p_order uuid,p_courier uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.commerce_admin(auth.uid()) OR p_courier IS NULL OR NOT public.has_role(p_courier,'delivery') THEN RAISE EXCEPTION 'Valid delivery partner and admin required'; END IF;
  UPDATE public.commerce_orders SET courier_id=p_courier WHERE id=p_order AND status IN ('placed','accepted','packing','ready');
  IF NOT FOUND THEN RAISE EXCEPTION 'Order cannot be assigned'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.commerce_assign(uuid,uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_assign(uuid,uuid) TO authenticated;
CREATE FUNCTION public.commerce_couriers() RETURNS TABLE(id uuid,name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT p.id,coalesce(p.full_name,'Delivery partner') FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id AND r.role='delivery' WHERE public.commerce_admin(auth.uid()) ORDER BY p.full_name,p.id;
$$;
REVOKE ALL ON FUNCTION public.commerce_couriers() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_couriers() TO authenticated;
CREATE FUNCTION public.commerce_save_zone(p_pin text,p_label text,p_fee integer,p_eta integer,p_active boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.commerce_admin(auth.uid()) THEN RAISE EXCEPTION 'Admin required'; END IF;
  INSERT INTO public.commerce_zones(pincode,label,fee_paise,eta_minutes,active) VALUES(p_pin,p_label,p_fee,p_eta,p_active)
  ON CONFLICT(pincode) DO UPDATE SET label=excluded.label,fee_paise=excluded.fee_paise,eta_minutes=excluded.eta_minutes,active=excluded.active;
END $$;
REVOKE ALL ON FUNCTION public.commerce_save_zone(text,text,integer,integer,boolean) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_save_zone(text,text,integer,integer,boolean) TO authenticated;

CREATE FUNCTION public.commerce_find_delivery_candidates(p_search text) RETURNS TABLE(id uuid,name text,is_delivery boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT p.id,coalesce(p.full_name,'Unnamed account'),public.has_role(p.id,'delivery'::public.app_role)
  FROM public.profiles p WHERE public.commerce_admin(auth.uid()) AND length(trim(coalesce(p_search,'')))>=2
  AND (strpos(lower(coalesce(p.full_name,'')),lower(left(trim(p_search),80)))>0 OR p.id::text=trim(p_search)) ORDER BY p.full_name,p.id LIMIT 50;
$$;
REVOKE ALL ON FUNCTION public.commerce_find_delivery_candidates(text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_find_delivery_candidates(text) TO authenticated;
CREATE FUNCTION public.commerce_set_delivery_role(p_user uuid,p_grant boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.commerce_admin(auth.uid()) OR p_grant IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=p_user) THEN RAISE EXCEPTION 'Valid account and admin required'; END IF;
  IF p_grant THEN INSERT INTO public.user_roles(user_id,role) VALUES(p_user,'delivery') ON CONFLICT(user_id,role) DO NOTHING;
  ELSE
    IF EXISTS(SELECT 1 FROM public.commerce_orders WHERE courier_id=p_user AND status NOT IN ('delivered','cancelled')) THEN RAISE EXCEPTION 'Reassign active orders before removing delivery access'; END IF;
    DELETE FROM public.user_roles WHERE user_id=p_user AND role='delivery';
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.commerce_set_delivery_role(uuid,boolean) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.commerce_set_delivery_role(uuid,boolean) TO authenticated;
