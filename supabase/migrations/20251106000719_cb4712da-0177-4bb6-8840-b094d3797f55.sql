-- Criar ENUM para badge types
CREATE TYPE public.badge_type AS ENUM ('destaque', 'verificado', 'vip');

-- Adicionar coluna badge_type na profiles
ALTER TABLE public.profiles 
ADD COLUMN badge_type public.badge_type DEFAULT NULL;

-- Adicionar badge_clicks na analytics
ALTER TABLE public.analytics
ADD COLUMN badge_clicks integer NOT NULL DEFAULT 0;

-- Função para incrementar badge clicks
CREATE OR REPLACE FUNCTION public.increment_badge_clicks(link_slug text, link_alias text DEFAULT NULL, utm_source_param text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  INSERT INTO public.analytics (link_id, alias, badge_clicks, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    badge_clicks = public.analytics.badge_clicks + 1,
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- Atualizar badge_type baseado no plano atual dos usuários
UPDATE public.profiles
SET badge_type = CASE
  WHEN plan = 'autonomo' THEN 'destaque'::badge_type
  WHEN plan = 'pro' THEN 'verificado'::badge_type
  WHEN plan = 'master' THEN 'vip'::badge_type
  ELSE NULL
END
WHERE plan IN ('autonomo', 'pro', 'master');