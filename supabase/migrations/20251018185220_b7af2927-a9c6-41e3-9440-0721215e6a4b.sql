-- Create enum for link types
CREATE TYPE public.link_type AS ENUM ('primary', 'alias', 'vanity');

-- Add new columns to links table
ALTER TABLE public.links 
  ADD COLUMN type public.link_type DEFAULT 'primary',
  ADD COLUMN alias text,
  ADD COLUMN target_path text;

-- Update existing links to be type 'primary'
UPDATE public.links SET type = 'primary' WHERE type IS NULL;

-- Make type NOT NULL after setting defaults
ALTER TABLE public.links ALTER COLUMN type SET NOT NULL;

-- Add unique constraints
CREATE UNIQUE INDEX unique_slug_for_primary_vanity 
  ON public.links(slug) 
  WHERE type IN ('primary', 'vanity');

CREATE UNIQUE INDEX unique_alias_per_user 
  ON public.links(user_id, alias) 
  WHERE type = 'alias';

-- Add alias column to analytics table
ALTER TABLE public.analytics ADD COLUMN alias text;

-- Create function to get plan limits
CREATE OR REPLACE FUNCTION public.get_plan_limits(user_plan text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN CASE user_plan
    WHEN 'free' THEN '{"aliases": 0, "vanity": 0}'::jsonb
    WHEN 'starter' THEN '{"aliases": 2, "vanity": 0}'::jsonb
    WHEN 'pro' THEN '{"aliases": 5, "vanity": 1}'::jsonb
    WHEN 'master' THEN '{"aliases": -1, "vanity": 5}'::jsonb
    ELSE '{"aliases": 0, "vanity": 0}'::jsonb
  END;
END;
$$;

-- Create function to check if user can create link
CREATE OR REPLACE FUNCTION public.can_create_link(
  p_user_id uuid,
  p_type public.link_type
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_plan text;
  v_limits jsonb;
  v_current_count integer;
  v_limit integer;
BEGIN
  -- Get user's plan
  SELECT plan INTO v_user_plan
  FROM public.profiles
  WHERE id = p_user_id;
  
  IF v_user_plan IS NULL THEN
    v_user_plan := 'free';
  END IF;
  
  -- Get plan limits
  v_limits := public.get_plan_limits(v_user_plan);
  
  -- Check based on type
  IF p_type = 'primary' THEN
    -- Only one primary allowed per user
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE user_id = p_user_id AND type = 'primary';
    
    RETURN v_current_count = 0;
    
  ELSIF p_type = 'alias' THEN
    v_limit := (v_limits->>'aliases')::integer;
    
    -- -1 means unlimited
    IF v_limit = -1 THEN
      RETURN true;
    END IF;
    
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE user_id = p_user_id AND type = 'alias';
    
    RETURN v_current_count < v_limit;
    
  ELSIF p_type = 'vanity' THEN
    v_limit := (v_limits->>'vanity')::integer;
    
    IF v_limit = 0 THEN
      RETURN false;
    END IF;
    
    IF v_limit = -1 THEN
      RETURN true;
    END IF;
    
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE user_id = p_user_id AND type = 'vanity';
    
    RETURN v_current_count < v_limit;
  END IF;
  
  RETURN false;
END;
$$;

-- Create function to suggest unique slug
CREATE OR REPLACE FUNCTION public.suggest_unique_slug(
  p_base_slug text,
  p_first_name text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_suggested_slug text;
  v_exists boolean;
BEGIN
  v_suggested_slug := p_base_slug || '-' || lower(p_first_name);
  
  -- Check if suggested slug exists
  SELECT EXISTS(
    SELECT 1 FROM public.links 
    WHERE slug = v_suggested_slug 
    AND type IN ('primary', 'vanity')
  ) INTO v_exists;
  
  IF v_exists THEN
    -- Add random number if still exists
    v_suggested_slug := v_suggested_slug || '-' || floor(random() * 1000)::text;
  END IF;
  
  RETURN v_suggested_slug;
END;
$$;

-- Update increment functions to support alias
CREATE OR REPLACE FUNCTION public.increment_page_views(link_slug text, link_alias text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link_id uuid;
  v_user_id uuid;
BEGIN
  -- Find link by slug and optional alias
  IF link_alias IS NOT NULL THEN
    SELECT id, user_id INTO v_link_id, v_user_id
    FROM public.links
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id, user_id INTO v_link_id, v_user_id
    FROM public.links
    WHERE slug = link_slug AND type IN ('primary', 'vanity')
    AND (expires_at IS NULL OR expires_at > now());
  END IF;
  
  IF v_link_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO public.analytics (link_id, slug, alias, user_id, page_views, last_view_at)
  VALUES (v_link_id, link_slug, link_alias, v_user_id, 1, now())
  ON CONFLICT (link_id) 
  DO UPDATE SET 
    page_views = analytics.page_views + 1,
    last_view_at = now(),
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_whatsapp_clicks(link_slug text, link_alias text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link_id uuid;
  v_user_id uuid;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id, user_id INTO v_link_id, v_user_id
    FROM public.links
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id, user_id INTO v_link_id, v_user_id
    FROM public.links
    WHERE slug = link_slug AND type IN ('primary', 'vanity')
    AND (expires_at IS NULL OR expires_at > now());
  END IF;
  
  IF v_link_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO public.analytics (link_id, slug, alias, user_id, whatsapp_clicks)
  VALUES (v_link_id, link_slug, link_alias, v_user_id, 1)
  ON CONFLICT (link_id) 
  DO UPDATE SET 
    whatsapp_clicks = analytics.whatsapp_clicks + 1,
    updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_vcard_downloads(link_slug text, link_alias text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link_id uuid;
  v_user_id uuid;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id, user_id INTO v_link_id, v_user_id
    FROM public.links
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id, user_id INTO v_link_id, v_user_id
    FROM public.links
    WHERE slug = link_slug AND type IN ('primary', 'vanity')
    AND (expires_at IS NULL OR expires_at > now());
  END IF;
  
  IF v_link_id IS NULL THEN
    RETURN;
  END IF;
  
  INSERT INTO public.analytics (link_id, slug, alias, user_id, vcard_downloads)
  VALUES (v_link_id, link_slug, link_alias, v_user_id, 1)
  ON CONFLICT (link_id) 
  DO UPDATE SET 
    vcard_downloads = analytics.vcard_downloads + 1,
    updated_at = now();
END;
$$;