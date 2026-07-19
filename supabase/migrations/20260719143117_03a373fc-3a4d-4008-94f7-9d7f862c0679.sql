
DROP POLICY IF EXISTS "public read active prompts" ON public.ai_prompts;
CREATE POLICY "public read active prompts" ON public.ai_prompts
  FOR SELECT USING (active = true);

DROP POLICY IF EXISTS "anyone insert ai log" ON public.ai_conversation_logs;
CREATE POLICY "insert own ai log" ON public.ai_conversation_logs
  FOR INSERT WITH CHECK (user_id IS NULL OR user_id = auth.uid());

DROP POLICY IF EXISTS "public update popular" ON public.popular_searches;

DROP POLICY IF EXISTS "public read site_settings" ON public.site_settings;
CREATE POLICY "public read site_settings" ON public.site_settings
  FOR SELECT USING (
    (value ? 'public') AND (value->>'public')::boolean = true
  );
