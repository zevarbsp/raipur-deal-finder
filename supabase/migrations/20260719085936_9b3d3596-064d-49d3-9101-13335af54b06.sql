-- Fast DB-only search: trigram indexes for ILIKE queries
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Merchants: search on name, tagline, description
CREATE INDEX IF NOT EXISTS idx_merchants_name_trgm
  ON public.merchants USING gin (name gin_trgm_ops)
  WHERE deleted_at IS NULL AND status = 'approved' AND is_published = true;

CREATE INDEX IF NOT EXISTS idx_merchants_tagline_trgm
  ON public.merchants USING gin (tagline gin_trgm_ops)
  WHERE deleted_at IS NULL AND status = 'approved' AND is_published = true;

CREATE INDEX IF NOT EXISTS idx_merchants_description_trgm
  ON public.merchants USING gin (description gin_trgm_ops)
  WHERE deleted_at IS NULL AND status = 'approved' AND is_published = true;

CREATE INDEX IF NOT EXISTS idx_merchants_address_trgm
  ON public.merchants USING gin (address gin_trgm_ops)
  WHERE deleted_at IS NULL AND status = 'approved' AND is_published = true;

-- Listings: search on title
CREATE INDEX IF NOT EXISTS idx_listings_title_trgm
  ON public.listings USING gin (title gin_trgm_ops)
  WHERE deleted_at IS NULL AND status = 'approved' AND is_published = true;

-- Categories / areas by slug (already covered by unique) and name
CREATE INDEX IF NOT EXISTS idx_categories_name_trgm
  ON public.categories USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_areas_name_trgm
  ON public.areas USING gin (name gin_trgm_ops);

-- Common list ordering: verified + rating for vertical listings
CREATE INDEX IF NOT EXISTS idx_merchants_vertical_rank
  ON public.merchants (vertical, is_verified DESC, rating_avg DESC)
  WHERE deleted_at IS NULL AND status = 'approved' AND is_published = true;