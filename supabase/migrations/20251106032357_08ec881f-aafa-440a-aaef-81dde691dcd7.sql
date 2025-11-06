-- Drop the existing function first
DROP FUNCTION IF EXISTS public.get_public_link_and_profile(text, text);

-- Recreate with profile_id added
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(
  slug_text text,
  alias_text text DEFAULT NULL::text
)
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
  redes jsonb,
  profile_photo text,
  banner_photo text,
  headline text,
  verified boolean,
  response_time text,
  video_url text,
  badges jsonb,
  whatsapp_number text,
  badge_type text,
  profile_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF alias_text IS NOT NULL THEN
    RETURN QUERY
    SELECT 
      l.whatsapp_number as phone_number,
      l.message, 
      l.vcard_url, 
      l.type, 
      l.target_path, 
      l.slug, 
      p.full_name, 
      p.avatar_url,
      p.cidade,
      p.plan,
      p.creci,
      p.areas_atuacao,
      p.segmentos,
      p.bio_text,
      p.redes,
      p.profile_photo,
      p.banner_photo,
      p.headline,
      p.verified,
      p.response_time,
      p.video_url,
      p.badges,
      p.whatsapp_number,
      p.badge_type::text,
      p.id as profile_id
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
      l.whatsapp_number as phone_number,
      l.message, 
      l.vcard_url, 
      l.type, 
      l.target_path, 
      l.slug, 
      p.full_name, 
      p.avatar_url,
      p.cidade,
      p.plan,
      p.creci,
      p.areas_atuacao,
      p.segmentos,
      p.bio_text,
      p.redes,
      p.profile_photo,
      p.banner_photo,
      p.headline,
      p.verified,
      p.response_time,
      p.video_url,
      p.badges,
      p.whatsapp_number,
      p.badge_type::text,
      p.id as profile_id
    FROM public.links l
    JOIN public.profiles p ON p.id = l.user_id
    WHERE l.slug = slug_text
      AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  END IF;
END;
$function$;