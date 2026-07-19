
ALTER TABLE public.places
  ADD COLUMN IF NOT EXISTS cover_image text,
  ADD COLUMN IF NOT EXISTS gallery text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS history text,
  ADD COLUMN IF NOT EXISTS highlights text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS travel_tips text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS safety_tips text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS faqs jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS itinerary jsonb,
  ADD COLUMN IF NOT EXISTS travel_guide_md text,
  ADD COLUMN IF NOT EXISTS videos jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS weather_summary text,
  ADD COLUMN IF NOT EXISTS nearby_cafes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS nearby_hospitals text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS nearby_shopping text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS pet_friendly boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS photography_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS drone_allowed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS accessibility text,
  ADD COLUMN IF NOT EXISTS washroom_available boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recommended_duration text,
  ADD COLUMN IF NOT EXISTS average_budget text,
  ADD COLUMN IF NOT EXISTS travel_time text,
  ADD COLUMN IF NOT EXISTS trip_type text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS popularity_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_generated_at timestamptz,
  ADD COLUMN IF NOT EXISTS meta_title text,
  ADD COLUMN IF NOT EXISTS meta_description text;

CREATE INDEX IF NOT EXISTS places_trip_type_gin ON public.places USING gin (trip_type);
CREATE INDEX IF NOT EXISTS places_popularity ON public.places (popularity_score DESC);
CREATE INDEX IF NOT EXISTS places_geo ON public.places (lat, lng);

CREATE TABLE IF NOT EXISTS public.saved_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  place_id uuid NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, place_id)
);

GRANT SELECT, INSERT, DELETE ON public.saved_places TO authenticated;
GRANT ALL ON public.saved_places TO service_role;

ALTER TABLE public.saved_places ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their saved places"
  ON public.saved_places
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
