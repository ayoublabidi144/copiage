CREATE TABLE public.answer_cache (
  cache_key text PRIMARY KEY,
  subject text NOT NULL,
  answer text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.answer_cache TO service_role;
ALTER TABLE public.answer_cache ENABLE ROW LEVEL SECURITY;