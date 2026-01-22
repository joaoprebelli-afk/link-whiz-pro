-- Update set_featured_imovel to allow up to 2 featured properties

CREATE OR REPLACE FUNCTION public.set_featured_imovel(p_imovel_id uuid DEFAULT NULL::uuid)
RETURNS TABLE(changed boolean, locked boolean, message text, current_featured_id uuid, featured_since timestamp with time zone, next_change_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid;
  v_now timestamptz := now();
  v_featured_count int;
  v_max_featured int := 2; -- Limite de 2 imóveis em destaque
  v_is_already_featured boolean;
  v_oldest_featured_id uuid;
  v_oldest_featured_since timestamptz;
  v_next timestamptz;
  v_remaining interval;
  v_days int;
  v_hours int;
  v_target_exists boolean;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Count current featured properties
  SELECT COUNT(*)
  INTO v_featured_count
  FROM public.imoveis
  WHERE corretor_id = v_user_id
    AND is_featured = true;

  -- Check if target is already featured
  IF p_imovel_id IS NOT NULL THEN
    SELECT is_featured
    INTO v_is_already_featured
    FROM public.imoveis
    WHERE id = p_imovel_id
      AND corretor_id = v_user_id;
  END IF;

  -- Get oldest featured for lock check (only applies when at limit)
  SELECT id, featured_since
  INTO v_oldest_featured_id, v_oldest_featured_since
  FROM public.imoveis
  WHERE corretor_id = v_user_id
    AND featured_since IS NOT NULL
  ORDER BY featured_since ASC
  LIMIT 1;

  -- Handle remove featured (p_imovel_id = NULL)
  IF p_imovel_id IS NULL THEN
    IF v_featured_count = 0 THEN
      RETURN QUERY SELECT false, false, 'Você não tem imóvel patrocinado no momento.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
      RETURN;
    END IF;

    -- Check lock on oldest featured
    IF v_oldest_featured_since IS NOT NULL THEN
      v_next := v_oldest_featured_since + interval '7 days';
      IF v_now < v_next THEN
        v_remaining := v_next - v_now;
        v_days := floor(extract(epoch from v_remaining) / 86400);
        IF v_days >= 1 THEN
          RETURN QUERY SELECT false, true,
            format('Você poderá remover o destaque em %s dia(s).', v_days),
            v_oldest_featured_id, v_oldest_featured_since, v_next;
          RETURN;
        END IF;

        v_hours := greatest(1, ceil(extract(epoch from v_remaining) / 3600)::int);
        RETURN QUERY SELECT false, true,
          format('Você poderá remover o destaque em %s hora(s).', v_hours),
          v_oldest_featured_id, v_oldest_featured_since, v_next;
        RETURN;
      END IF;
    END IF;

    -- Clear oldest featured
    UPDATE public.imoveis
    SET is_featured = false,
        featured_since = NULL
    WHERE id = v_oldest_featured_id;

    RETURN QUERY SELECT true, false, 'Imóvel patrocinado removido.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  -- If already featured, just return
  IF v_is_already_featured THEN
    RETURN QUERY SELECT false, false, 'Este imóvel já está patrocinado.', p_imovel_id, v_oldest_featured_since, (v_oldest_featured_since + interval '7 days');
    RETURN;
  END IF;

  -- Validate ownership of target property
  SELECT EXISTS(
    SELECT 1 FROM public.imoveis
    WHERE id = p_imovel_id
      AND corretor_id = v_user_id
  ) INTO v_target_exists;

  IF NOT v_target_exists THEN
    RAISE EXCEPTION 'Imóvel inválido.';
  END IF;

  -- If at limit, check lock on oldest before replacing
  IF v_featured_count >= v_max_featured THEN
    IF v_oldest_featured_since IS NOT NULL THEN
      v_next := v_oldest_featured_since + interval '7 days';
      IF v_now < v_next THEN
        v_remaining := v_next - v_now;
        v_days := floor(extract(epoch from v_remaining) / 86400);
        IF v_days >= 1 THEN
          RETURN QUERY SELECT false, true,
            format('Limite de %s imóveis patrocinados atingido. Você poderá trocar em %s dia(s).', v_max_featured, v_days),
            v_oldest_featured_id, v_oldest_featured_since, v_next;
          RETURN;
        END IF;

        v_hours := greatest(1, ceil(extract(epoch from v_remaining) / 3600)::int);
        RETURN QUERY SELECT false, true,
          format('Limite de %s imóveis patrocinados atingido. Você poderá trocar em %s hora(s).', v_max_featured, v_hours),
          v_oldest_featured_id, v_oldest_featured_since, v_next;
        RETURN;
      END IF;
    END IF;

    -- Remove oldest to make room
    UPDATE public.imoveis
    SET is_featured = false,
        featured_since = NULL
    WHERE id = v_oldest_featured_id;
  END IF;

  -- Set new featured
  UPDATE public.imoveis
  SET is_featured = true,
      featured_since = v_now
  WHERE id = p_imovel_id
    AND corretor_id = v_user_id;

  RETURN QUERY SELECT true, false, 'Imóvel marcado como patrocinado ⭐', p_imovel_id, v_now, (v_now + interval '7 days');
END;
$function$;

-- Add comment explaining the limit
COMMENT ON FUNCTION public.set_featured_imovel(uuid) IS 'Gerencia imóveis patrocinados com limite de 2 por corretor e lock de 7 dias por imóvel';