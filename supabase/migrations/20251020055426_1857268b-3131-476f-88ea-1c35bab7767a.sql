-- Add bio-related columns to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS creci TEXT,
ADD COLUMN IF NOT EXISTS areas_atuacao TEXT[],
ADD COLUMN IF NOT EXISTS segmentos TEXT[],
ADD COLUMN IF NOT EXISTS bio_text TEXT,
ADD COLUMN IF NOT EXISTS redes JSONB,
ADD COLUMN IF NOT EXISTS cidade TEXT;

-- Drop existing function to recreate with new return type
DROP FUNCTION IF EXISTS public.get_public_link_and_profile(text, text);

-- Recreate function with bio data based on plan
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(slug_text text, alias_text text DEFAULT NULL::text)
RETURNS TABLE(
  phone_number text,
  message text,
  vcard_url text,
  type link_type,
  target_path text,
  slug text,
  full_name text,
  avatar_url text,
  cidade text,
  plan text,
  creci text,
  areas_atuacao text[],
  segmentos text[],
  bio_text text,
  redes jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF alias_text IS NOT NULL THEN
    RETURN QUERY
    SELECT 
      l.phone_number, 
      l.message, 
      l.vcard_url, 
      l.type, 
      l.target_path, 
      l.slug, 
      p.full_name, 
      p.avatar_url,
      p.cidade,
      p.plan,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.creci ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.areas_atuacao ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.segmentos ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.bio_text ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.redes ELSE NULL END
    FROM public.links l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.slug = slug_text
      AND l.alias = alias_text
      AND l.type = 'alias'
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  ELSE
    RETURN QUERY
    SELECT 
      l.phone_number, 
      l.message, 
      l.vcard_url, 
      l.type, 
      l.target_path, 
      l.slug, 
      p.full_name, 
      p.avatar_url,
      p.cidade,
      p.plan,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.creci ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.areas_atuacao ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.segmentos ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.bio_text ELSE NULL END,
      CASE WHEN p.plan != 'free' AND p.plan != 'gratuito' THEN p.redes ELSE NULL END
    FROM public.links l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.slug = slug_text
      AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  END IF;
END;
$function$;