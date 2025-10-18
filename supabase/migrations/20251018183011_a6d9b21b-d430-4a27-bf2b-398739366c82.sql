-- Create update timestamp function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create analytics table
CREATE TABLE public.analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id UUID NOT NULL UNIQUE REFERENCES public.links(id) ON DELETE CASCADE,
  page_views INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks INTEGER NOT NULL DEFAULT 0,
  vcard_downloads INTEGER NOT NULL DEFAULT 0,
  last_view_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view their own analytics
CREATE POLICY "Users can view their own analytics"
  ON public.analytics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.links
      WHERE links.id = analytics.link_id
      AND links.user_id = auth.uid()
    )
  );

-- Index for performance
CREATE INDEX idx_analytics_link_id ON public.analytics(link_id);

-- Trigger to update updated_at
CREATE TRIGGER update_analytics_updated_at
  BEFORE UPDATE ON public.analytics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to increment page views
CREATE OR REPLACE FUNCTION public.increment_page_views(link_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_link_id uuid;
BEGIN
  SELECT id INTO v_link_id
  FROM public.links
  WHERE slug = link_slug
  AND (expires_at IS NULL OR expires_at > now());
  
  IF v_link_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO public.analytics (link_id, page_views, last_view_at)
  VALUES (v_link_id, 1, now())
  ON CONFLICT (link_id) 
  DO UPDATE SET 
    page_views = analytics.page_views + 1,
    last_view_at = now(),
    updated_at = now();
END;
$$;

-- Function to increment WhatsApp clicks
CREATE OR REPLACE FUNCTION public.increment_whatsapp_clicks(link_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_link_id uuid;
BEGIN
  SELECT id INTO v_link_id
  FROM public.links
  WHERE slug = link_slug
  AND (expires_at IS NULL OR expires_at > now());
  
  IF v_link_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO public.analytics (link_id, whatsapp_clicks)
  VALUES (v_link_id, 1)
  ON CONFLICT (link_id) 
  DO UPDATE SET 
    whatsapp_clicks = analytics.whatsapp_clicks + 1,
    updated_at = now();
END;
$$;

-- Function to increment vCard downloads
CREATE OR REPLACE FUNCTION public.increment_vcard_downloads(link_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_link_id uuid;
BEGIN
  SELECT id INTO v_link_id
  FROM public.links
  WHERE slug = link_slug
  AND (expires_at IS NULL OR expires_at > now());
  
  IF v_link_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO public.analytics (link_id, vcard_downloads)
  VALUES (v_link_id, 1)
  ON CONFLICT (link_id) 
  DO UPDATE SET 
    vcard_downloads = analytics.vcard_downloads + 1,
    updated_at = now();
END;
$$;