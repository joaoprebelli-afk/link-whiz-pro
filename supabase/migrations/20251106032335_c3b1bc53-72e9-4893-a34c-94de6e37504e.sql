-- Create helper function to expose user_id by slug publicly
CREATE OR REPLACE FUNCTION public.get_user_id_by_slug(slug_text text, alias_text text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid;
BEGIN
  IF alias_text IS NOT NULL THEN
    SELECT l.user_id INTO v_user_id
    FROM public.links l
    WHERE l.slug = slug_text
      AND l.alias = alias_text
      AND l.type = 'alias'
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  ELSE
    SELECT l.user_id INTO v_user_id
    FROM public.links l
    WHERE l.slug = slug_text
      AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  END IF;
  RETURN v_user_id;
END;
$function$;