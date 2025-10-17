-- Add click_count column to links table
ALTER TABLE public.links 
ADD COLUMN click_count integer NOT NULL DEFAULT 0;

-- Create function to increment click count securely
CREATE OR REPLACE FUNCTION public.increment_link_clicks(link_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.links
  SET click_count = click_count + 1
  WHERE slug = link_slug
    AND (expires_at IS NULL OR expires_at > now());
END;
$$;

-- Enable realtime for the links table
ALTER PUBLICATION supabase_realtime ADD TABLE public.links;