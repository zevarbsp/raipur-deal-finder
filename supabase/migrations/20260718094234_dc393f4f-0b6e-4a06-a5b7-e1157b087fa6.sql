
-- Enum for document kinds
DO $$ BEGIN
  CREATE TYPE public.vendor_doc_kind AS ENUM ('gst','pan','aadhaar','license','fssai','rera','trade_license','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM ('draft','submitted','in_review','approved','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- SUBSCRIPTION PLANS
-- ============================================================
CREATE TABLE public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT,
  price_inr INTEGER NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 365,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.subscription_plans TO anon, authenticated;
GRANT ALL ON public.subscription_plans TO service_role;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active plans" ON public.subscription_plans
  FOR SELECT USING (is_active = true);
CREATE POLICY "Admins manage plans" ON public.subscription_plans
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE TRIGGER trg_subscription_plans_updated
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

INSERT INTO public.subscription_plans (slug,name,tagline,price_inr,duration_days,features,sort) VALUES
  ('free','Free','Get discovered on Raipur Deal',0,365,
   '["Verified listing","Up to 5 photos","WhatsApp lead button","Basic analytics"]'::jsonb, 1),
  ('silver','Silver','Grow your local reach',1499,365,
   '["Everything in Free","Featured in category","Up to 20 photos","Priority support","Weekly insights"]'::jsonb, 2),
  ('gold','Gold','Top of Raipur',4999,365,
   '["Everything in Silver","Homepage placement","Unlimited photos & offers","Dedicated account manager","City-wide banner slots"]'::jsonb, 3);

-- ============================================================
-- MERCHANTS: attach plan
-- ============================================================
ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS plan_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ;

-- ============================================================
-- VENDOR APPLICATIONS
-- ============================================================
CREATE TABLE public.vendor_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vertical public.vertical NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  status public.application_status NOT NULL DEFAULT 'draft',
  current_step SMALLINT NOT NULL DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vendor_applications_owner ON public.vendor_applications(owner_user_id, updated_at DESC);
CREATE INDEX idx_vendor_applications_status ON public.vendor_applications(status, submitted_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_applications TO authenticated;
GRANT ALL ON public.vendor_applications TO service_role;
ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read own applications" ON public.vendor_applications
  FOR SELECT TO authenticated USING (owner_user_id = auth.uid());
CREATE POLICY "Owners insert own applications" ON public.vendor_applications
  FOR INSERT TO authenticated WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Owners update own drafts" ON public.vendor_applications
  FOR UPDATE TO authenticated
  USING (owner_user_id = auth.uid() AND status IN ('draft','rejected'))
  WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Owners delete own drafts" ON public.vendor_applications
  FOR DELETE TO authenticated USING (owner_user_id = auth.uid() AND status = 'draft');

CREATE POLICY "Admins read all applications" ON public.vendor_applications
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE POLICY "Admins update any application" ON public.vendor_applications
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));

CREATE TRIGGER trg_vendor_applications_updated
  BEFORE UPDATE ON public.vendor_applications
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();

-- Guard: owners cannot change status/reviewer/merchant_id or reassign ownership
CREATE OR REPLACE FUNCTION public.tg_vendor_applications_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_admin BOOLEAN := public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin');
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT is_admin THEN
      IF NEW.status <> 'draft' THEN RAISE EXCEPTION 'New applications must start as draft'; END IF;
      IF NEW.merchant_id IS NOT NULL OR NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL THEN
        RAISE EXCEPTION 'Review fields are admin-only';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NOT is_admin THEN
      -- Owners may transition draft -> submitted, or edit while draft/rejected
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT (OLD.status = 'draft' AND NEW.status = 'submitted')
           AND NOT (OLD.status = 'rejected' AND NEW.status = 'draft') THEN
          RAISE EXCEPTION 'Only admins can change application status';
        END IF;
      END IF;
      IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
         OR NEW.merchant_id IS DISTINCT FROM OLD.merchant_id
         OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
         OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
         OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes THEN
        RAISE EXCEPTION 'Review fields are admin-only';
      END IF;
      IF NEW.status = 'submitted' AND NEW.submitted_at IS NULL THEN
        NEW.submitted_at := now();
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_vendor_applications_guard
  BEFORE INSERT OR UPDATE ON public.vendor_applications
  FOR EACH ROW EXECUTE FUNCTION public.tg_vendor_applications_guard();

-- ============================================================
-- VENDOR DOCUMENTS
-- ============================================================
CREATE TABLE public.vendor_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.vendor_applications(id) ON DELETE CASCADE,
  kind public.vendor_doc_kind NOT NULL,
  number TEXT,
  file_path TEXT,
  mime TEXT,
  size_bytes INTEGER,
  status public.merchant_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vendor_documents_app ON public.vendor_documents(application_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_documents TO authenticated;
GRANT ALL ON public.vendor_documents TO service_role;
ALTER TABLE public.vendor_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage own docs" ON public.vendor_documents
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.vendor_applications a WHERE a.id = application_id AND a.owner_user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.vendor_applications a WHERE a.id = application_id AND a.owner_user_id = auth.uid()));
CREATE POLICY "Admins view all docs" ON public.vendor_documents
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE POLICY "Admins update docs" ON public.vendor_documents
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'city_admin'));
CREATE TRIGGER trg_vendor_documents_updated
  BEFORE UPDATE ON public.vendor_documents
  FOR EACH ROW EXECUTE FUNCTION public.tg_touch_updated_at();
