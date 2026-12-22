-- Additive commerce module. Existing directory, listings and deals are untouched.
begin;
create table public.commerce_stores (
  merchant_id uuid primary key references public.merchants(id),
  enabled boolean not null default false,
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise between 0 and 100000),
  delivery_area_ids uuid[] not null default '{}' check (cardinality(delivery_area_ids) <= 30),
  updated_at timestamptz not null default now()
);
create table public.commerce_products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id),
  name text not null check (length(btrim(name)) between 2 and 120),
  category text not null check (length(btrim(category)) between 2 and 60),
  unit text not null check (length(btrim(unit)) between 1 and 60),
  image_url text check (image_url is null or (length(image_url) <= 2048 and image_url ~ '^https://')),
  price_paise integer not null check (price_paise between 1 and 100000000),
  mrp_paise integer check (mrp_paise >= price_paise and mrp_paise <= 100000000),
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);
create index commerce_products_merchant_idx on public.commerce_products(merchant_id);
create index commerce_products_catalog_idx on public.commerce_products(category, merchant_id) where active and stock > 0;
create table public.commerce_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  merchant_id uuid not null references public.merchants(id),
  request_id uuid not null,
  area_id uuid not null references public.areas(id),
  contact_name text not null check (length(btrim(contact_name)) between 2 and 100),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  delivery_address text not null check (length(btrim(delivery_address)) between 10 and 500),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  delivery_fee_paise integer not null check (delivery_fee_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + delivery_fee_paise) stored,
  status text not null default 'pending' check (status in ('pending','accepted','packing','out_for_delivery','delivered','cancelled')),
  payment_method text not null default 'cod' check (payment_method = 'cod'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(customer_id, request_id)
);
create index commerce_orders_customer_idx on public.commerce_orders(customer_id, created_at desc);
create index commerce_orders_merchant_idx on public.commerce_orders(merchant_id, created_at desc);
create table public.commerce_order_items (
  order_id uuid not null references public.commerce_orders(id),
  product_id uuid not null references public.commerce_products(id),
  name text not null,
  unit text not null,
  quantity integer not null check (quantity between 1 and 99),
  price_paise integer not null check (price_paise > 0),
  primary key(order_id, product_id)
);

-- Direct table writes/reads are not granted. The RPCs are the exclusive access path.
alter table public.commerce_stores enable row level security;
alter table public.commerce_products enable row level security;
alter table public.commerce_orders enable row level security;
alter table public.commerce_order_items enable row level security;
revoke all on public.commerce_stores, public.commerce_products, public.commerce_orders, public.commerce_order_items from public, anon, authenticated;

create function public.commerce_can_manage(p_merchant uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, public as $$
  select auth.uid() is not null and (
    public.has_role(auth.uid(), 'super_admin'::public.app_role)
    or public.has_role(auth.uid(), 'city_admin'::public.app_role)
    or exists(select 1 from public.merchants m where m.id = p_merchant and m.owner_user_id = auth.uid())
  )
$$;

create function public.commerce_areas() returns jsonb
language sql stable security definer set search_path = pg_catalog, public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by sort_order, name), '[]'::jsonb)
 from public.areas where lower(city) = 'raipur' and is_active
$$;

create function public.commerce_catalog(p_area uuid default null, p_search text default '', p_category text default '', p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
 select coalesce(jsonb_agg(to_jsonb(t) order by t.name, t.id), '[]'::jsonb)
 from (
   select p.id,p.merchant_id,p.name,p.category,p.unit,p.image_url,p.price_paise,p.mrp_paise,p.stock,
          m.name merchant_name,m.slug merchant_slug,s.delivery_fee_paise,s.delivery_area_ids
   from public.commerce_products p
   join public.commerce_stores s on s.merchant_id=p.merchant_id and s.enabled
   join public.merchants m on m.id=p.merchant_id
   where p.active and p.stock > 0 and m.status='approved' and m.is_published and m.deleted_at is null
     and not m.is_demo and m.owner_user_id is not null and lower(m.city)='raipur'
     and m.vertical in ('shops','marketplace','restaurants')
     and (p_area is null or p_area = any(s.delivery_area_ids))
     and exists(select 1 from public.areas a where a.id=any(s.delivery_area_ids) and a.is_active and lower(a.city)='raipur')
     and (coalesce(p_category,'')='' or p.category=p_category)
     and (coalesce(p_search,'')='' or strpos(lower(p.name || ' ' || m.name || ' ' || p.category), lower(left(p_search,100))) > 0)
   order by p.name,p.id limit 60 offset greatest(0,least(coalesce(p_offset,0),10000))
 ) t
$$;

create function public.commerce_manage_stores() returns jsonb
language sql stable security definer set search_path = pg_catalog, public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'enabled',coalesce(s.enabled,false),
  'delivery_fee_paise',coalesce(s.delivery_fee_paise,0),'delivery_area_ids',coalesce(s.delivery_area_ids,'{}'::uuid[])) order by m.name),'[]'::jsonb)
 from public.merchants m left join public.commerce_stores s on s.merchant_id=m.id
 where public.commerce_can_manage(m.id) and (
   (lower(m.city)='raipur' and not m.is_demo and m.owner_user_id is not null
    and m.deleted_at is null and m.status='approved' and m.is_published
    and m.vertical in ('shops','marketplace','restaurants'))
   or s.merchant_id is not null
 )
$$;

create function public.commerce_save_store(p_merchant uuid,p_enabled boolean,p_fee integer,p_areas uuid[]) returns void
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
 if not public.commerce_can_manage(p_merchant) then raise exception 'Not authorized'; end if;
 if not exists(select 1 from public.merchants m where m.id=p_merchant and m.status='approved' and m.is_published
    and m.deleted_at is null and not m.is_demo and m.owner_user_id is not null and lower(m.city)='raipur'
    and m.vertical in ('shops','marketplace','restaurants')) then raise exception 'Shop is not eligible'; end if;
 if p_areas is null or p_enabled is null or cardinality(p_areas)>30 or
    (p_enabled and cardinality(p_areas)=0) or exists(select 1 from unnest(p_areas) as ids(id)
       where ids.id is null or not exists(select 1 from public.areas a where a.id=ids.id and a.is_active and lower(a.city)='raipur'))
 then raise exception 'Choose active Raipur delivery areas'; end if;
 insert into public.commerce_stores(merchant_id,enabled,delivery_fee_paise,delivery_area_ids)
 values(p_merchant,p_enabled,p_fee,p_areas)
 on conflict(merchant_id) do update set enabled=excluded.enabled,delivery_fee_paise=excluded.delivery_fee_paise,
 delivery_area_ids=excluded.delivery_area_ids,updated_at=now();
end $$;

create function public.commerce_manage_products(p_merchant uuid) returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, public as $$
begin
 if not public.commerce_can_manage(p_merchant) then raise exception 'Not authorized'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(t) order by t.name,t.id),'[]'::jsonb) from
 (select * from public.commerce_products where merchant_id=p_merchant order by name,id limit 1000) t);
end $$;

create function public.commerce_save_product(p_merchant uuid,p_id uuid,p_revision integer,p_name text,p_category text,p_unit text,p_image text,
 p_price integer,p_mrp integer,p_stock integer,p_active boolean) returns uuid
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_id uuid;
begin
 if p_stock is null or p_stock not between 0 and 100000 then raise exception 'Invalid stock'; end if;
 if p_category not in ('Grocery & essentials','Fruits & vegetables','Dairy & bakery','Food & snacks','Fashion & footwear','Jewellery & accessories','Electronics','Beauty & personal care','Home & kitchen','Furniture & decor','Books & stationery','Sports & fitness','Toys & gifts','Pet supplies','Other') then raise exception 'Invalid category'; end if;
 if not public.commerce_can_manage(p_merchant) then raise exception 'Not authorized'; end if;
 if not exists(select 1 from public.merchants m where m.id=p_merchant and m.status='approved' and m.is_published
    and m.deleted_at is null and not m.is_demo and m.owner_user_id is not null and lower(m.city)='raipur'
    and m.vertical in ('shops','marketplace','restaurants')) then raise exception 'Shop is not eligible'; end if;
 if p_id is null then
   insert into public.commerce_products(merchant_id,name,category,unit,image_url,price_paise,mrp_paise,stock,active)
   values(p_merchant,btrim(p_name),btrim(p_category),btrim(p_unit),nullif(btrim(p_image),''),p_price,p_mrp,p_stock,p_active)
   returning id into v_id;
 else
   update public.commerce_products set name=btrim(p_name),category=btrim(p_category),unit=btrim(p_unit),image_url=nullif(btrim(p_image),''),
    price_paise=p_price,mrp_paise=p_mrp,stock=p_stock,active=p_active,revision=revision+1,updated_at=now()
   where id=p_id and merchant_id=p_merchant and revision=p_revision returning id into v_id;
   if v_id is null then raise exception 'Product changed. Refresh before editing stock.'; end if;
 end if;
 return v_id;
end $$;

-- Client submits IDs, quantities and quoted price. Server locks/revalidates and computes all totals.
create function public.commerce_checkout(p_request uuid,p_merchant uuid,p_area uuid,p_name text,p_phone text,p_address text,p_items jsonb,p_expected_total bigint)
returns uuid language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_user uuid := auth.uid(); v_id uuid; v_fee integer; v_sum bigint:=0; v_item record; v_product public.commerce_products%rowtype;
begin
 if v_user is null then raise exception 'Sign in to order'; end if;
 if p_request is null then raise exception 'Request ID required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text || ':' || p_request::text,0));
 select id into v_id from public.commerce_orders where customer_id=v_user and request_id=p_request;
 if found then return v_id; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Invalid cart'; end if;
 if jsonb_array_length(p_items) not between 1 and 30 then raise exception 'Cart must contain 1–30 products'; end if;
 if not exists(select 1 from public.areas a where a.id=p_area and a.is_active and lower(a.city)='raipur') then raise exception 'Choose a delivery area'; end if;
 select s.delivery_fee_paise into v_fee
 from public.commerce_stores s join public.merchants m on m.id=s.merchant_id
 where s.merchant_id=p_merchant and s.enabled and p_area=any(s.delivery_area_ids)
   and m.status='approved' and m.is_published and m.deleted_at is null and not m.is_demo and m.owner_user_id is not null
   and lower(m.city)='raipur' and m.vertical in ('shops','marketplace','restaurants') for share of s,m;
 if not found then raise exception 'This store does not deliver to the selected area'; end if;
 if exists(select 1 from jsonb_to_recordset(p_items) as x(id uuid,quantity integer) group by id
    having id is null or count(*)>1 or bool_or(quantity is null or quantity not between 1 and 99))
 then raise exception 'Invalid product quantity'; end if;
 for v_item in select * from jsonb_to_recordset(p_items) as x(id uuid,quantity integer,price_paise integer) order by id
 loop
   select * into v_product from public.commerce_products where id=v_item.id and merchant_id=p_merchant for update;
   if not found or not v_product.active or v_product.stock<v_item.quantity or v_product.price_paise is distinct from v_item.price_paise
   then raise exception 'Price or availability changed; review your cart'; end if;
   v_sum:=v_sum+v_product.price_paise::bigint*v_item.quantity;
 end loop;
 if p_expected_total is distinct from v_sum+v_fee then raise exception 'Delivery fee changed; review your cart'; end if;
 insert into public.commerce_orders(customer_id,merchant_id,request_id,area_id,contact_name,phone,delivery_address,subtotal_paise,delivery_fee_paise)
 values(v_user,p_merchant,p_request,p_area,btrim(p_name),btrim(p_phone),btrim(p_address),v_sum,v_fee) returning id into v_id;
 for v_item in select * from jsonb_to_recordset(p_items) as x(id uuid,quantity integer) order by id loop
   update public.commerce_products set stock=stock-v_item.quantity,revision=revision+1,updated_at=now() where id=v_item.id returning * into v_product;
   insert into public.commerce_order_items values(v_id,v_product.id,v_product.name,v_product.unit,v_item.quantity,v_product.price_paise);
 end loop;
 return v_id;
end $$;

create function public.commerce_orders_for(p_merchant uuid default null) returns jsonb
language plpgsql stable security definer set search_path = pg_catalog, public as $$
begin
 if auth.uid() is null or (p_merchant is not null and not public.commerce_can_manage(p_merchant)) then raise exception 'Not authorized'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc),'[]'::jsonb) from (
  select o.id,o.status,o.total_paise,o.subtotal_paise,o.delivery_fee_paise,o.created_at,o.contact_name,o.phone,o.delivery_address,
   o.payment_method,m.name merchant_name,a.name area_name,
   (select coalesce(jsonb_agg(jsonb_build_object('name',i.name,'unit',i.unit,'quantity',i.quantity,'price_paise',i.price_paise) order by i.name),'[]'::jsonb)
    from public.commerce_order_items i where i.order_id=o.id) items
  from public.commerce_orders o join public.merchants m on m.id=o.merchant_id join public.areas a on a.id=o.area_id
  where (p_merchant is null and o.customer_id=auth.uid()) or (p_merchant is not null and o.merchant_id=p_merchant)
  order by o.created_at desc limit 100
 ) t);
end $$;

create function public.commerce_order_status(p_id uuid,p_status text) returns void
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_order public.commerce_orders%rowtype; v_item record;
begin
 if auth.uid() is null then raise exception 'Not authorized'; end if;
 select * into v_order from public.commerce_orders where id=p_id for update;
 if not found then raise exception 'Order not found'; end if;
 if not public.commerce_can_manage(v_order.merchant_id) and not (v_order.customer_id=auth.uid() and v_order.status='pending' and p_status='cancelled')
 then raise exception 'Not authorized'; end if;
 if p_status is null or not (
   (v_order.status='pending' and p_status in ('accepted','cancelled')) or
   (v_order.status='accepted' and p_status in ('packing','cancelled')) or
   (v_order.status='packing' and p_status in ('out_for_delivery','cancelled')) or
   (v_order.status='out_for_delivery' and p_status in ('delivered','cancelled'))
 ) then raise exception 'Invalid order transition'; end if;
 if p_status='cancelled' then
   for v_item in select product_id,quantity from public.commerce_order_items where order_id=p_id order by product_id loop
     update public.commerce_products set stock=stock+v_item.quantity,revision=revision+1,updated_at=now() where id=v_item.product_id;
   end loop;
 end if;
 update public.commerce_orders set status=p_status,updated_at=now() where id=p_id;
end $$;

revoke execute on function public.commerce_can_manage(uuid),public.commerce_areas(),public.commerce_catalog(uuid,text,text,integer),
 public.commerce_manage_stores(),public.commerce_save_store(uuid,boolean,integer,uuid[]),public.commerce_manage_products(uuid),
 public.commerce_save_product(uuid,uuid,integer,text,text,text,text,integer,integer,integer,boolean),
 public.commerce_checkout(uuid,uuid,uuid,text,text,text,jsonb,bigint),public.commerce_orders_for(uuid),public.commerce_order_status(uuid,text) from public, anon, authenticated;
grant execute on function public.commerce_areas(),public.commerce_catalog(uuid,text,text,integer) to anon, authenticated;
grant execute on function public.commerce_manage_stores(),public.commerce_save_store(uuid,boolean,integer,uuid[]),public.commerce_manage_products(uuid),
 public.commerce_save_product(uuid,uuid,integer,text,text,text,text,integer,integer,integer,boolean),
 public.commerce_checkout(uuid,uuid,uuid,text,text,text,jsonb,bigint),public.commerce_orders_for(uuid),public.commerce_order_status(uuid,text) to authenticated;
commit;
