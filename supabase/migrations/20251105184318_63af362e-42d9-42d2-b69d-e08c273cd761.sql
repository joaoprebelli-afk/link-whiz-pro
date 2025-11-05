-- Corrigir as funções de analytics para usar os nomes corretos das colunas

-- 1. Corrigir increment_page_views
CREATE OR REPLACE FUNCTION public.increment_page_views(link_slug text, link_alias text DEFAULT NULL::text, utm_source_param text DEFAULT NULL::text)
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

  INSERT INTO public.analytics (link_id, alias, total_page_views, last_view_at, last_utm_source)
  VALUES (v_link_id, link_alias, 1, now(), utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    total_page_views = public.analytics.total_page_views + 1,
    last_view_at = now(),
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$function$;