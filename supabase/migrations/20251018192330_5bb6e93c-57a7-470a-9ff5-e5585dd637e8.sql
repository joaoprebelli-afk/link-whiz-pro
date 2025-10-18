-- HOTFIX: Atualizar registros antigos e garantir compatibilidade
-- Esta migração corrige links existentes que não possuem o campo 'type' preenchido

-- 1. Atualizar registros antigos: se is_primary = true, definir type = 'primary'
UPDATE public.links
SET type = 'primary'
WHERE type IS NULL AND is_primary = true;

-- 2. Para registros sem type e sem is_primary definido, assumir primary
UPDATE public.links
SET type = 'primary'
WHERE type IS NULL;

-- 3. Garantir que type nunca seja null daqui pra frente
ALTER TABLE public.links 
ALTER COLUMN type SET NOT NULL;

-- 4. Criar trigger para sincronizar is_primary com type (retrocompatibilidade)
CREATE OR REPLACE FUNCTION public.sync_link_type()
RETURNS TRIGGER AS $$
BEGIN
  -- Se type = 'primary', garantir is_primary = true
  IF NEW.type = 'primary' THEN
    NEW.is_primary := true;
  ELSE
    NEW.is_primary := false;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger em INSERT e UPDATE
DROP TRIGGER IF EXISTS sync_link_type_trigger ON public.links;
CREATE TRIGGER sync_link_type_trigger
BEFORE INSERT OR UPDATE ON public.links
FOR EACH ROW
EXECUTE FUNCTION public.sync_link_type();

-- 5. Atualizar a função increment_page_views para funcionar com ou sem alias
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
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
    AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;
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

-- 6. Atualizar a função increment_whatsapp_clicks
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
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
    AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;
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

-- 7. Atualizar a função increment_vcard_downloads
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
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
    AND (expires_at IS NULL OR expires_at > now())
    LIMIT 1;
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