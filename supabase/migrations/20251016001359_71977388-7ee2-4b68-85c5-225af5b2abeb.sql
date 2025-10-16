-- Remove the overly permissive public policy
DROP POLICY IF EXISTS "Public links are viewable by anyone" ON public.links;

-- Create a security definer function that returns only necessary data for a specific slug
CREATE OR REPLACE FUNCTION get_link_by_slug(slug_text text)
RETURNS TABLE (
  phone_number text,
  message text
)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    l.phone_number,
    l.message
  FROM
    public.links as l
  WHERE
    l.slug = slug_text
    AND (l.expires_at IS NULL OR l.expires_at > now());
END;
$$;