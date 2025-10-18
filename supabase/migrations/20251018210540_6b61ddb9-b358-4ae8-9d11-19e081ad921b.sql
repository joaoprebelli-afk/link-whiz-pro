-- 1) Public RPC to fetch link + profile for public routes (no auth required)
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(
  slug_text text,
  alias_text text DEFAULT NULL
)
RETURNS TABLE (
  phone_number text,
  message text,
  vcard_url text,
  type public.link_type,
  target_path text,
  slug text,
  full_name text,
  avatar_url text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF alias_text IS NOT NULL THEN
    RETURN QUERY
    SELECT l.phone_number, l.message, l.vcard_url, l.type, l.target_path, l.slug, p.full_name, p.avatar_url
    FROM public.links l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.slug = slug_text
      AND l.alias = alias_text
      AND l.type = 'alias'
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  ELSE
    RETURN QUERY
    SELECT l.phone_number, l.message, l.vcard_url, l.type, l.target_path, l.slug, p.full_name, p.avatar_url
    FROM public.links l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.slug = slug_text
      AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  END IF;
END;
$$;

-- 2) Fix analytics increment functions to match analytics table columns
-- Remove references to non-existent columns (slug, user_id) and upsert by link_id

CREATE OR REPLACE FUNCTION public.increment_page_views(
  link_slug text,
  link_alias text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_link_id uuid;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id
    FROM public.links
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id
    FROM public.links
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.analytics (link_id, alias, page_views, last_view_at)
  VALUES (v_link_id, link_alias, 1, now())
  ON CONFLICT (link_id)
  DO UPDATE SET
    page_views = public.analytics.page_views + 1,
    last_view_at = now(),
    updated_at = now();
END;
$function$;

CREATE OR REPLACE FUNCTION public.increment_whatsapp_clicks(
  link_slug text,
  link_alias text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_link_id uuid;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id
    FROM public.links
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id
    FROM public.links
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.analytics (link_id, alias, whatsapp_clicks)
  VALUES (v_link_id, link_alias, 1)
  ON CONFLICT (link_id)
  DO UPDATE SET
    whatsapp_clicks = public.analytics.whatsapp_clicks + 1,
    updated_at = now();
END;
$function$;

CREATE OR REPLACE FUNCTION public.increment_vcard_downloads(
  link_slug text,
  link_alias text DEFAULT NULL::text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_link_id uuid;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id
    FROM public.links
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id
    FROM public.links
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.analytics (link_id, alias, vcard_downloads)
  VALUES (v_link_id, link_alias, 1)
  ON CONFLICT (link_id)
  DO UPDATE SET
    vcard_downloads = public.analytics.vcard_downloads + 1,
    updated_at = now();
END;
$function$;