
-- Fix: restrict ai_prompts SELECT to admins only
DROP POLICY IF EXISTS "public read active prompts" ON public.ai_prompts;
CREATE POLICY "admins read prompts" ON public.ai_prompts
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- Fix: trip_plans should default to private
ALTER TABLE public.trip_plans ALTER COLUMN is_public SET DEFAULT false;
