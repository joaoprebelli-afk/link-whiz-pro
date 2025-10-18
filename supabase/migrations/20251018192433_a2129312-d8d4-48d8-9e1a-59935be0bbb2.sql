-- SECURITY FIX: Garantir search_path em todas as funções
-- Esta migração adiciona SET search_path às funções existentes para segurança

-- Atualizar normalize_phone_number com search_path
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Remove all non-digit characters from phone_number
  NEW.phone_number := regexp_replace(NEW.phone_number, '[^0-9]', '', 'g');
  RETURN NEW;
END;
$$;

-- Atualizar update_updated_at_column com search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Atualizar increment_link_clicks com search_path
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

-- Atualizar sync_link_type com search_path
CREATE OR REPLACE FUNCTION public.sync_link_type()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Se type = 'primary', garantir is_primary = true
  IF NEW.type = 'primary' THEN
    NEW.is_primary := true;
  ELSE
    NEW.is_primary := false;
  END IF;
  RETURN NEW;
END;
$$;