
ALTER TABLE public.merchants ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.listings  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_merchants_is_demo ON public.merchants(is_demo) WHERE is_demo = true;
CREATE INDEX IF NOT EXISTS idx_listings_is_demo  ON public.listings(is_demo)  WHERE is_demo = true;
