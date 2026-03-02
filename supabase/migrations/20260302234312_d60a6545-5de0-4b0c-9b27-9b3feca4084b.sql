
-- 1) Fix trigger: slug is ONLY set on INSERT, never changed on UPDATE
CREATE OR REPLACE FUNCTION public.set_imovel_slug()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Only generate slug on INSERT or if slug is NULL
  IF TG_OP = 'INSERT' OR NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := public.generate_imovel_slug(NEW.titulo, NEW.id);
  ELSE
    -- On UPDATE, always preserve the existing slug
    NEW.slug := OLD.slug;
  END IF;
  RETURN NEW;
END;
$function$;

-- 2) Add metrics columns to imoveis for ALL properties
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS whatsapp_clicks_count integer DEFAULT 0;
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS leads_count integer DEFAULT 0;

-- 3) RPC to increment imovel views (any property)
CREATE OR REPLACE FUNCTION public.increment_imovel_views(p_imovel_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.imoveis
  SET views_count = COALESCE(views_count, 0) + 1,
      updated_at = now()
  WHERE id = p_imovel_id AND ativo = true;
END;
$function$;

-- 4) RPC to increment imovel whatsapp clicks (any property)
CREATE OR REPLACE FUNCTION public.increment_imovel_whatsapp(p_imovel_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.imoveis
  SET whatsapp_clicks_count = COALESCE(whatsapp_clicks_count, 0) + 1,
      updated_at = now()
  WHERE id = p_imovel_id AND ativo = true;
END;
$function$;

-- 5) RPC to increment imovel lead count (any property)
CREATE OR REPLACE FUNCTION public.increment_imovel_leads(p_imovel_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.imoveis
  SET leads_count = COALESCE(leads_count, 0) + 1,
      updated_at = now()
  WHERE id = p_imovel_id AND ativo = true;
END;
$function$;
