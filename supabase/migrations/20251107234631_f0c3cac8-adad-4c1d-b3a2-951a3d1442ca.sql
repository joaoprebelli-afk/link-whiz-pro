-- Allow public to validate review links by token and mark as used once
-- 1) Safe public SELECT: only active (not used, not expired) rows
DROP POLICY IF EXISTS "Public can validate active review tokens" ON public.review_links;
CREATE POLICY "Public can validate active review tokens"
ON public.review_links
FOR SELECT
USING (
  used = false AND expires_at > now()
);

-- 2) Safe public UPDATE: allow marking a token as used (one-way)
DROP POLICY IF EXISTS "Public can mark review token used once" ON public.review_links;
CREATE POLICY "Public can mark review token used once"
ON public.review_links
FOR UPDATE
USING (
  used = false AND expires_at > now()
)
WITH CHECK (
  used = true
);

-- Optional: ensure faster lookup by token
CREATE INDEX IF NOT EXISTS idx_review_links_token ON public.review_links (token);
