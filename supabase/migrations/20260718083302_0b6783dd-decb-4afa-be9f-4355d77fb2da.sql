
-- Extend vertical enum
ALTER TYPE public.vertical ADD VALUE IF NOT EXISTS 'marketplace';
ALTER TYPE public.vertical ADD VALUE IF NOT EXISTS 'classifieds';
