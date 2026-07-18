-- =========================================================================
-- 1. Soft-delete + owner index on merchants
-- =========================================================================
ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS merchants_owner_created_idx
  ON public.merchants (owner_user_id, created_at DESC)
  WHERE deleted_at IS NULL;

-- Public list policies must exclude soft-deleted rows.
-- Recreate the public SELECT policy to include the deleted_at filter.
DROP POLICY IF EXISTS "Anyone can view approved published merchants" ON public.merchants;
CREATE POLICY "Anyone can view approved published merchants"
  ON public.merchants
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'approved'
    AND is_published = true
    AND deleted_at IS NULL
  );

-- =========================================================================
-- 2. Storage RLS for the merchant-media bucket
-- Files live at:  merchant-media/{user_id}/{merchant_id}/{filename}
-- =========================================================================

-- Public read (bucket is private; RLS opens read access)
DROP POLICY IF EXISTS "merchant_media_public_read" ON storage.objects;
CREATE POLICY "merchant_media_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'merchant-media');

-- Owner-only writes: user must upload into a folder matching their auth uid
DROP POLICY IF EXISTS "merchant_media_owner_insert" ON storage.objects;
CREATE POLICY "merchant_media_owner_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'merchant-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND lower(coalesce(metadata->>'mimetype', '')) LIKE 'image/%'
    AND coalesce((metadata->>'size')::bigint, 0) <= 3145728  -- 3 MB
  );

DROP POLICY IF EXISTS "merchant_media_owner_update" ON storage.objects;
CREATE POLICY "merchant_media_owner_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'merchant-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'merchant-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "merchant_media_owner_delete" ON storage.objects;
CREATE POLICY "merchant_media_owner_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'merchant-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can manage every file in this bucket
DROP POLICY IF EXISTS "merchant_media_admin_all" ON storage.objects;
CREATE POLICY "merchant_media_admin_all"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'merchant-media'
    AND (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'city_admin'))
  )
  WITH CHECK (
    bucket_id = 'merchant-media'
    AND (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'city_admin'))
  );