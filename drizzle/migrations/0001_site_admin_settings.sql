CREATE TABLE public.site_settings(id integer PRIMARY KEY DEFAULT 1 CHECK(id=1),site_name text NOT NULL DEFAULT 'EduDZ AI Pro',hero_title text,hero_description text,maintenance boolean NOT NULL DEFAULT false,chat_enabled boolean NOT NULL DEFAULT true,maintenance_message text NOT NULL DEFAULT 'الموقع قيد الصيانة، نعود قريباً.',disabled_subjects text[] NOT NULL DEFAULT '{}',subject_labels jsonb NOT NULL DEFAULT '{}',updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.site_settings TO anon,authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public site settings" ON public.site_settings FOR SELECT TO anon,authenticated USING(true);
INSERT INTO public.site_settings(id) VALUES(1);