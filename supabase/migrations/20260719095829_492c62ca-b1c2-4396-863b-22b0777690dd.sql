
CREATE TABLE public.places (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  address TEXT,
  distance_km NUMERIC(6,2),
  google_maps_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  best_time_to_visit TEXT,
  opening_hours TEXT,
  entry_fee TEXT,
  parking_available BOOLEAN NOT NULL DEFAULT false,
  family_friendly BOOLEAN NOT NULL DEFAULT true,
  couple_friendly BOOLEAN NOT NULL DEFAULT true,
  kids_friendly BOOLEAN NOT NULL DEFAULT false,
  images TEXT[] NOT NULL DEFAULT '{}',
  tags TEXT[] NOT NULL DEFAULT '{}',
  nearby_restaurants TEXT[] NOT NULL DEFAULT '{}',
  nearby_hotels TEXT[] NOT NULL DEFAULT '{}',
  nearby_businesses TEXT[] NOT NULL DEFAULT '{}',
  nearby_petrol_pump TEXT[] NOT NULL DEFAULT '{}',
  nearby_atm TEXT[] NOT NULL DEFAULT '{}',
  is_published BOOLEAN NOT NULL DEFAULT true,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.places TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.places TO authenticated;
GRANT ALL ON public.places TO service_role;

ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published places"
  ON public.places FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins manage places"
  ON public.places FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'city_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'city_admin'));

CREATE INDEX places_name_trgm ON public.places USING gin (name gin_trgm_ops);
CREATE INDEX places_desc_trgm ON public.places USING gin (description gin_trgm_ops);
CREATE INDEX places_category_trgm ON public.places USING gin (category gin_trgm_ops);
CREATE INDEX places_tags_gin ON public.places USING gin (tags);
CREATE INDEX places_sort ON public.places (sort_order, distance_km);

CREATE TRIGGER tg_places_touch_updated_at
  BEFORE UPDATE ON public.places
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
