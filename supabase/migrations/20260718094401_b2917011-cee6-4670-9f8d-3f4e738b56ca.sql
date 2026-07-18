CREATE POLICY "Vendors manage own doc files" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'vendor-docs' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'vendor-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Admins read all vendor docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'vendor-docs'
    AND (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin')));