
ALTER TABLE public.review_links ADD COLUMN IF NOT EXISTS max_uses integer NOT NULL DEFAULT 5;
ALTER TABLE public.review_links ADD COLUMN IF NOT EXISTS uses_count integer NOT NULL DEFAULT 0;
