REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.site_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.site_settings TO anon, authenticated;
GRANT ALL ON TABLE public.site_settings TO service_role;