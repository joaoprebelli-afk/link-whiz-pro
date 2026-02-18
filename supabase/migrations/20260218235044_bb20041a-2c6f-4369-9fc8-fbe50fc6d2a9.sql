
-- Drop old restrictive UPDATE policy and create a new one that supports multi-use
DROP POLICY IF EXISTS "Public can mark review token used once" ON public.review_links;

CREATE POLICY "Public can update review link usage"
ON public.review_links
FOR UPDATE
USING (
  (uses_count < max_uses) AND (expires_at > now())
)
WITH CHECK (true);
