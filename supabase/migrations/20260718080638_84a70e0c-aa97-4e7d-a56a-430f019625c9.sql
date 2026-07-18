
-- =========================================================
-- Enums
-- =========================================================
CREATE TYPE public.merchant_status AS ENUM ('pending','approved','rejected','suspended');
CREATE TYPE public.vertical AS ENUM ('shops','restaurants','services','jobs','events','property','rentals','buy_sell','offers');

-- =========================================================
-- Categories
-- =========================================================
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical public.vertical NOT NULL,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT,
  sort_order INT NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (vertical, slug)
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active categories" ON public.categories
  FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE TRIGGER categories_touch_updated_at BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
CREATE INDEX idx_categories_vertical ON public.categories(vertical, sort_order);

-- =========================================================
-- Areas
-- =========================================================
CREATE TABLE public.areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city TEXT NOT NULL DEFAULT 'raipur',
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (city, slug)
);
GRANT SELECT ON public.areas TO anon, authenticated;
GRANT ALL ON public.areas TO service_role;
ALTER TABLE public.areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active areas" ON public.areas
  FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "Admins manage areas" ON public.areas
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE TRIGGER areas_touch_updated_at BEFORE UPDATE ON public.areas
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
CREATE INDEX idx_areas_city ON public.areas(city, sort_order);

-- =========================================================
-- Merchants (shared graph)
-- =========================================================
CREATE TABLE public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,
  vertical public.vertical NOT NULL DEFAULT 'shops',
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  area_id UUID REFERENCES public.areas(id) ON DELETE SET NULL,
  city TEXT NOT NULL DEFAULT 'raipur',
  address TEXT,
  phone_e164 TEXT,
  whatsapp_e164 TEXT,
  email TEXT,
  website TEXT,
  cover_image_url TEXT,
  logo_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status public.merchant_status NOT NULL DEFAULT 'pending',
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  facets JSONB NOT NULL DEFAULT '{}'::jsonb,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0,
  rating_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.merchants TO authenticated;
GRANT SELECT ON public.merchants TO anon;
GRANT ALL ON public.merchants TO service_role;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;

-- Public sees approved + published
CREATE POLICY "Public reads approved merchants" ON public.merchants
  FOR SELECT TO anon, authenticated
  USING (status = 'approved' AND is_published = true);

-- Owner sees any-status merchant they own
CREATE POLICY "Owner reads own merchant" ON public.merchants
  FOR SELECT TO authenticated
  USING (owner_user_id = auth.uid());

-- Admins see everything
CREATE POLICY "Admins read all merchants" ON public.merchants
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));

-- Any authenticated user can create a merchant they own; must start pending & unpublished
CREATE POLICY "Users create own merchant" ON public.merchants
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_user_id = auth.uid()
    AND status = 'pending'
    AND is_published = false
    AND is_verified = false
  );

-- Owner updates own merchant (status/verified changes enforced by trigger below)
CREATE POLICY "Owner updates own merchant" ON public.merchants
  FOR UPDATE TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

-- Admins update any merchant
CREATE POLICY "Admins update any merchant" ON public.merchants
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));

-- Guard: only admins can flip status / is_verified / is_published upgrades
CREATE OR REPLACE FUNCTION public.tg_merchants_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_admin BOOLEAN := public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin');
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.status IS DISTINCT FROM OLD.status
        OR NEW.is_verified IS DISTINCT FROM OLD.is_verified) AND NOT is_admin THEN
      RAISE EXCEPTION 'Only admins can change merchant status or verification';
    END IF;
    -- Owners may publish/unpublish only after approval
    IF NEW.is_published IS DISTINCT FROM OLD.is_published
       AND NOT is_admin
       AND NEW.status <> 'approved' THEN
      RAISE EXCEPTION 'Merchant must be approved before it can be published';
    END IF;
    -- Owner cannot reassign ownership
    IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id AND NOT is_admin THEN
      RAISE EXCEPTION 'Cannot change merchant owner';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.tg_merchants_guard() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER merchants_guard BEFORE UPDATE ON public.merchants
  FOR EACH ROW EXECUTE FUNCTION public.tg_merchants_guard();
CREATE TRIGGER merchants_touch_updated_at BEFORE UPDATE ON public.merchants
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

CREATE INDEX idx_merchants_public ON public.merchants(vertical, category_id, area_id) WHERE status='approved' AND is_published=true;
CREATE INDEX idx_merchants_owner ON public.merchants(owner_user_id);
CREATE INDEX idx_merchants_slug ON public.merchants(slug);

-- =========================================================
-- Seed data (Raipur)
-- =========================================================
INSERT INTO public.categories (vertical, slug, name, icon, sort_order) VALUES
  ('shops','cafes','Cafés','coffee',10),
  ('shops','restaurants','Restaurants','utensils',20),
  ('shops','salons','Salons','scissors',30),
  ('shops','spas','Spas & Wellness','sparkles',40),
  ('shops','gyms','Gyms & Fitness','dumbbell',50),
  ('shops','shopping','Shopping','shopping-bag',60),
  ('shops','sweets','Sweets & Bakery','cake',70),
  ('shops','hotels','Hotels & Stays','bed',80),
  ('shops','bookstores','Bookstores','book-open',90),
  ('shops','services','Local Services','wrench',100);

INSERT INTO public.areas (city, slug, name, sort_order) VALUES
  ('raipur','civil-lines','Civil Lines',10),
  ('raipur','shankar-nagar','Shankar Nagar',20),
  ('raipur','telibandha','Telibandha',30),
  ('raipur','pandri','Pandri',40),
  ('raipur','devendra-nagar','Devendra Nagar',50),
  ('raipur','vip-road','VIP Road',60),
  ('raipur','kachna','Kachna',70),
  ('raipur','tatibandh','Tatibandh',80);
