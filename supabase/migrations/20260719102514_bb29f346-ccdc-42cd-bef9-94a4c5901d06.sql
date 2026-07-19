CREATE TABLE public.trip_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  share_slug text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex'),
  title text NOT NULL,
  trip_type text NOT NULL,
  destination text,
  params jsonb NOT NULL DEFAULT '{}'::jsonb,
  itinerary jsonb NOT NULL DEFAULT '[]'::jsonb,
  cost jsonb NOT NULL DEFAULT '{}'::jsonb,
  weather jsonb,
  alerts jsonb NOT NULL DEFAULT '[]'::jsonb,
  places_covered jsonb NOT NULL DEFAULT '[]'::jsonb,
  merchants_covered jsonb NOT NULL DEFAULT '[]'::jsonb,
  cover_image_url text,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_plans TO authenticated;
GRANT SELECT ON public.trip_plans TO anon;
GRANT ALL ON public.trip_plans TO service_role;

ALTER TABLE public.trip_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public trips readable by anyone"
  ON public.trip_plans FOR SELECT
  USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users create own trips"
  ON public.trip_plans FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own trips"
  ON public.trip_plans FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own trips"
  ON public.trip_plans FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX trip_plans_user_idx ON public.trip_plans (user_id, created_at DESC);
CREATE INDEX trip_plans_slug_idx ON public.trip_plans (share_slug);

CREATE TRIGGER trip_plans_touch_updated_at
  BEFORE UPDATE ON public.trip_plans
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();