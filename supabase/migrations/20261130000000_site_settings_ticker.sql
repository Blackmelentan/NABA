-- =====================================================================
-- NABA — Site Settings table (Top Ribbon / Ticker & global settings)
-- Run in Supabase SQL Editor:
--   https://supabase.com/dashboard/project/qaxozohjsbezanbazrhz/sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings"
  ON public.site_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Auth write site_settings" ON public.site_settings;
CREATE POLICY "Auth write site_settings"
  ON public.site_settings FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

INSERT INTO public.site_settings (key, value)
VALUES (
  'ticker',
  '{"enabled": true, "items": ["Youth Hub is now live · Mentorship applications open", "Edinburgh to Lagos Road Trip · 6 Nov 2027", "70+ Community Businesses Listed"]}'::jsonb
)
ON CONFLICT (key) DO NOTHING;
