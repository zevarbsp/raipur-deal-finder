
-- Helper: is current user any admin?
CREATE OR REPLACE FUNCTION public.is_admin(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.has_role(_uid, 'super_admin'::app_role)
    OR public.has_role(_uid, 'city_admin'::app_role)
    OR public.has_role(_uid, 'moderator'::app_role)
    OR public.has_role(_uid, 'content_manager'::app_role)
    OR public.has_role(_uid, 'marketing_manager'::app_role)
    OR public.has_role(_uid, 'seo_manager'::app_role)
    OR public.has_role(_uid, 'vendor_manager'::app_role)
    OR public.has_role(_uid, 'support'::app_role)
$$;

-- 1. admin_activity_logs
CREATE TABLE public.admin_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  summary text,
  diff jsonb DEFAULT '{}'::jsonb,
  ip inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_activity_created ON public.admin_activity_logs(created_at DESC);
CREATE INDEX idx_admin_activity_entity ON public.admin_activity_logs(entity_type, entity_id);
GRANT SELECT, INSERT ON public.admin_activity_logs TO authenticated;
GRANT ALL ON public.admin_activity_logs TO service_role;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read activity" ON public.admin_activity_logs FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "admins write activity" ON public.admin_activity_logs FOR INSERT TO authenticated WITH CHECK (public.is_admin(auth.uid()));

-- 2. site_settings
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read site_settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins write site_settings" ON public.site_settings FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER trg_site_settings_updated BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- 3. homepage_sections
CREATE TABLE public.homepage_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  title text,
  subtitle text,
  layout text NOT NULL DEFAULT 'grid',
  source text NOT NULL DEFAULT 'auto',
  filters jsonb NOT NULL DEFAULT '{}'::jsonb,
  manual_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  item_limit int NOT NULL DEFAULT 8,
  sort_by text DEFAULT 'created_at',
  position int NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  visible_desktop boolean NOT NULL DEFAULT true,
  visible_mobile boolean NOT NULL DEFAULT true,
  background text,
  cta_label text,
  cta_url text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_homepage_sections_pos ON public.homepage_sections(position);
GRANT SELECT ON public.homepage_sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.homepage_sections TO authenticated;
GRANT ALL ON public.homepage_sections TO service_role;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read sections" ON public.homepage_sections FOR SELECT TO anon, authenticated USING (deleted_at IS NULL);
CREATE POLICY "admins write sections" ON public.homepage_sections FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER trg_homepage_sections_updated BEFORE UPDATE ON public.homepage_sections FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- 4. menus
CREATE TABLE public.menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location text NOT NULL UNIQUE,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.menus TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menus TO authenticated;
GRANT ALL ON public.menus TO service_role;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read menus" ON public.menus FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins write menus" ON public.menus FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER trg_menus_updated BEFORE UPDATE ON public.menus FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- 5. banners
CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  image_url text,
  cta_label text,
  target_url text,
  placement text NOT NULL DEFAULT 'homepage_hero',
  start_at timestamptz,
  end_at timestamptz,
  position int NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_banners_placement ON public.banners(placement, position);
GRANT SELECT ON public.banners TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active banners" ON public.banners FOR SELECT TO anon, authenticated USING (deleted_at IS NULL);
CREATE POLICY "admins write banners" ON public.banners FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER trg_banners_updated BEFORE UPDATE ON public.banners FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- 6. coupons
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL DEFAULT 'percent',
  discount_value numeric NOT NULL DEFAULT 0,
  min_order numeric DEFAULT 0,
  usage_limit int,
  used_count int NOT NULL DEFAULT 0,
  starts_at timestamptz,
  expires_at timestamptz,
  scope jsonb NOT NULL DEFAULT '{}'::jsonb,
  enabled boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.coupons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.coupons TO authenticated;
GRANT ALL ON public.coupons TO service_role;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read coupons" ON public.coupons FOR SELECT TO anon, authenticated USING (deleted_at IS NULL AND enabled);
CREATE POLICY "admins write coupons" ON public.coupons FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER trg_coupons_updated BEFORE UPDATE ON public.coupons FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- 7. offers
CREATE TABLE public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  discount text,
  terms text,
  image_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  featured boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_offers_merchant ON public.offers(merchant_id);
CREATE INDEX idx_offers_featured ON public.offers(featured) WHERE featured;
GRANT SELECT ON public.offers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.offers TO authenticated;
GRANT ALL ON public.offers TO service_role;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active offers" ON public.offers FOR SELECT TO anon, authenticated USING (deleted_at IS NULL AND enabled);
CREATE POLICY "admins write offers" ON public.offers FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER trg_offers_updated BEFORE UPDATE ON public.offers FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- 8. search tables
CREATE TABLE public.search_synonyms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term text NOT NULL,
  synonyms text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.search_synonyms TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.search_synonyms TO authenticated;
GRANT ALL ON public.search_synonyms TO service_role;
ALTER TABLE public.search_synonyms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read synonyms" ON public.search_synonyms FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins write synonyms" ON public.search_synonyms FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.search_blocked_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.search_blocked_terms TO authenticated;
GRANT ALL ON public.search_blocked_terms TO service_role;
ALTER TABLE public.search_blocked_terms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage blocked terms" ON public.search_blocked_terms FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.popular_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  hits int NOT NULL DEFAULT 1,
  last_searched_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_popular_searches_query ON public.popular_searches(lower(query));
GRANT SELECT, INSERT, UPDATE ON public.popular_searches TO anon, authenticated;
GRANT ALL ON public.popular_searches TO service_role;
ALTER TABLE public.popular_searches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read popular" ON public.popular_searches FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public log popular" ON public.popular_searches FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "public update popular" ON public.popular_searches FOR UPDATE TO anon, authenticated USING (true);

-- 9. ai_prompts + ai_conversation_logs
CREATE TABLE public.ai_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL,
  version int NOT NULL DEFAULT 1,
  content text NOT NULL,
  notes text,
  active boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (key, version)
);
CREATE INDEX idx_ai_prompts_active ON public.ai_prompts(key) WHERE active;
GRANT SELECT ON public.ai_prompts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ai_prompts TO authenticated;
GRANT ALL ON public.ai_prompts TO service_role;
ALTER TABLE public.ai_prompts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active prompts" ON public.ai_prompts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins write prompts" ON public.ai_prompts FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.ai_conversation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  mode text,
  query text,
  response text,
  messages jsonb DEFAULT '[]'::jsonb,
  tokens_in int,
  tokens_out int,
  latency_ms int,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ai_logs_created ON public.ai_conversation_logs(created_at DESC);
GRANT SELECT, INSERT ON public.ai_conversation_logs TO authenticated, anon;
GRANT ALL ON public.ai_conversation_logs TO service_role;
ALTER TABLE public.ai_conversation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read ai logs" ON public.ai_conversation_logs FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "anyone insert ai log" ON public.ai_conversation_logs FOR INSERT TO anon, authenticated WITH CHECK (true);

-- 10. notifications_outbox
CREATE TABLE public.notifications_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel text NOT NULL,
  audience jsonb NOT NULL DEFAULT '{}'::jsonb,
  subject text,
  body text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  scheduled_at timestamptz,
  sent_at timestamptz,
  status text NOT NULL DEFAULT 'queued',
  error text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_outbox_status ON public.notifications_outbox(status, scheduled_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications_outbox TO authenticated;
GRANT ALL ON public.notifications_outbox TO service_role;
ALTER TABLE public.notifications_outbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage outbox" ON public.notifications_outbox FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- 11. media_folders + media_assets
CREATE TABLE public.media_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  parent_id uuid REFERENCES public.media_folders(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_folders TO authenticated;
GRANT ALL ON public.media_folders TO service_role;
ALTER TABLE public.media_folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage folders" ON public.media_folders FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id uuid REFERENCES public.media_folders(id) ON DELETE SET NULL,
  bucket text NOT NULL DEFAULT 'merchant-media',
  path text NOT NULL,
  url text,
  mime text,
  size_bytes int,
  width int,
  height int,
  alt text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_media_folder ON public.media_assets(folder_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets TO authenticated;
GRANT ALL ON public.media_assets TO service_role;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage media" ON public.media_assets FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- 12. redirects
CREATE TABLE public.redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_path text NOT NULL UNIQUE,
  to_path text NOT NULL,
  status_code int NOT NULL DEFAULT 301,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.redirects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.redirects TO authenticated;
GRANT ALL ON public.redirects TO service_role;
ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read redirects" ON public.redirects FOR SELECT TO anon, authenticated USING (enabled);
CREATE POLICY "admins write redirects" ON public.redirects FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- 13. import/export jobs
CREATE TABLE public.import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,
  filename text,
  status text NOT NULL DEFAULT 'pending',
  total int DEFAULT 0,
  processed int DEFAULT 0,
  errors jsonb DEFAULT '[]'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.import_jobs TO authenticated;
GRANT ALL ON public.import_jobs TO service_role;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage import jobs" ON public.import_jobs FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.export_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,
  format text NOT NULL DEFAULT 'csv',
  status text NOT NULL DEFAULT 'pending',
  file_url text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.export_jobs TO authenticated;
GRANT ALL ON public.export_jobs TO service_role;
ALTER TABLE public.export_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage export jobs" ON public.export_jobs FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- 14. saved_views
CREATE TABLE public.saved_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entity text NOT NULL,
  name text NOT NULL,
  filters jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_saved_views_user ON public.saved_views(user_id, entity);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_views TO authenticated;
GRANT ALL ON public.saved_views TO service_role;
ALTER TABLE public.saved_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own views" ON public.saved_views FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Seeds
INSERT INTO public.homepage_sections (key, title, subtitle, layout, source, item_limit, position) VALUES
  ('hero', 'Best Deals in Raipur', 'Discover the city''s finest', 'hero', 'auto', 5, 0),
  ('featured_categories', 'Explore Categories', NULL, 'grid', 'auto', 12, 1),
  ('trending_merchants', 'Trending in Raipur', NULL, 'carousel', 'auto', 8, 2),
  ('featured_restaurants', 'Top Restaurants', NULL, 'carousel', 'auto', 8, 3),
  ('featured_resorts', 'Weekend Getaways', NULL, 'carousel', 'auto', 6, 4),
  ('featured_places', 'Places to Visit', NULL, 'grid', 'auto', 6, 5),
  ('trip_planner_cta', 'Plan Your Trip', 'Let AI craft your perfect Raipur day', 'banner', 'manual', 1, 6),
  ('latest_blogs', 'From the Blog', NULL, 'grid', 'auto', 3, 7)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.menus (location, items) VALUES
  ('header', '[]'::jsonb),
  ('footer', '[]'::jsonb),
  ('mobile_bottom_nav', '[]'::jsonb)
ON CONFLICT (location) DO NOTHING;

INSERT INTO public.site_settings (key, value, description) VALUES
  ('branding', '{"site_name":"Raipur Deal","tagline":"Your city, curated","logo_url":null,"favicon_url":null,"primary_color":"#6366f1"}'::jsonb, 'Site branding'),
  ('contact', '{"email":"hello@raipurdeal.com","phone":"","whatsapp":"","address":"Raipur, Chhattisgarh"}'::jsonb, 'Contact information'),
  ('social', '{"instagram":"","facebook":"","twitter":"","youtube":""}'::jsonb, 'Social links'),
  ('seo', '{"default_title":"Raipur Deal","default_description":"Discover the best businesses in Raipur","og_image":null}'::jsonb, 'Default SEO'),
  ('features', '{"ai_guide_enabled":true,"trip_planner_enabled":true,"reviews_enabled":true}'::jsonb, 'Feature flags')
ON CONFLICT (key) DO NOTHING;
