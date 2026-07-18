
CREATE TABLE public.sidebar_widgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  title text NOT NULL,
  subtitle text,
  enabled boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.sidebar_widgets TO anon;
GRANT SELECT, UPDATE ON public.sidebar_widgets TO authenticated;
GRANT ALL ON public.sidebar_widgets TO service_role;

ALTER TABLE public.sidebar_widgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read enabled widgets"
  ON public.sidebar_widgets FOR SELECT
  USING (enabled = true);

CREATE POLICY "admins read all widgets"
  ON public.sidebar_widgets FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "admins update widgets"
  ON public.sidebar_widgets FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE INDEX sidebar_widgets_enabled_pos_idx
  ON public.sidebar_widgets (enabled, position);

CREATE TRIGGER trg_sidebar_widgets_touch
  BEFORE UPDATE ON public.sidebar_widgets
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

INSERT INTO public.sidebar_widgets (key, title, subtitle, enabled, position) VALUES
  ('featured_offers',    'Featured Offers',     'Hand-picked savings this week',  true,  10),
  ('todays_deals',       'Today''s Deals',      'Fresh drops every morning',      true,  20),
  ('trending_products',  'Trending Products',   'What Raipur is buying now',      true,  30),
  ('top_rated',          'Top Rated in Raipur', 'Loved by 500+ locals',           true,  40),
  ('whatsapp_support',   'WhatsApp Support',    'Chat with us instantly',         true,  50),
  ('newsletter',         'Weekly Newsletter',   'Get deals in your inbox',        true,  60),
  ('festival_deals',     'Festival Deals',      'Diwali, Eid & more',             false, 70),
  ('sponsored',          'Sponsored Businesses','Featured partners',              false, 80),
  ('featured_vendors',   'Featured Vendors',    'Verified local sellers',         false, 90),
  ('popular_services',   'Popular Services',    'Salon, repair & more',           false, 100),
  ('recent_listings',    'Recently Added',      'Just posted',                    false, 110),
  ('upcoming_events',    'Upcoming Events',     'This weekend in Raipur',         false, 120),
  ('latest_jobs',        'Latest Jobs',         'Hiring near you',                false, 130),
  ('popular_blogs',      'Popular Reads',       'From the Raipur Deal blog',      false, 140),
  ('mobile_app',         'Get the App',         'iOS & Android — coming soon',    false, 150),
  ('advertise',          'Advertise With Us',   'Reach 100k Raipur locals',       false, 160),
  ('become_vendor',      'Become a Vendor',     'List your business free',        false, 170),
  ('customer_support',   'Customer Support',    'We''re here 9am–9pm',            false, 180);
