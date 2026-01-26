-- First drop the trigger that depends on the function
DROP TRIGGER IF EXISTS trg_enforce_featured_imovel_lock ON public.imoveis;

-- Now we can drop the function
DROP FUNCTION IF EXISTS public.enforce_featured_imovel_lock();

-- Recreate set_featured_imovel without 7-day lock logic
-- Now it's a simple toggle with limit of 2 featured properties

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
  v_max_featured int := 2;
  v_is_already_featured boolean;
  v_target_exists boolean;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Count current featured properties
  SELECT COUNT(*)
  INTO v_featured_count
  FROM public.imoveis i
  WHERE i.corretor_id = v_user_id
    AND i.is_featured = true;

  -- Handle remove featured when p_imovel_id is NULL
  IF p_imovel_id IS NULL THEN
    -- Find the oldest featured to remove
    UPDATE public.imoveis
    SET is_featured = false,
        featured_since = NULL
    WHERE id = (
      SELECT i.id FROM public.imoveis i
      WHERE i.corretor_id = v_user_id
        AND i.is_featured = true
      ORDER BY i.featured_since ASC
      LIMIT 1
    )
    AND corretor_id = v_user_id;

    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  -- Check if target is already featured
  SELECT i.is_featured
  INTO v_is_already_featured
  FROM public.imoveis i
  WHERE i.id = p_imovel_id
    AND i.corretor_id = v_user_id;

  -- If already featured, remove it (toggle off)
  IF v_is_already_featured THEN
    UPDATE public.imoveis
    SET is_featured = false,
        featured_since = NULL
    WHERE id = p_imovel_id
      AND corretor_id = v_user_id;

    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  -- Validate ownership of target property
  SELECT EXISTS(
    SELECT 1 FROM public.imoveis i
    WHERE i.id = p_imovel_id
      AND i.corretor_id = v_user_id
  ) INTO v_target_exists;

  IF NOT v_target_exists THEN
    RAISE EXCEPTION 'Imóvel inválido.';
  END IF;

  -- If at limit, show error (no auto-replace, no lock)
  IF v_featured_count >= v_max_featured THEN
    RETURN QUERY SELECT false, false, 
      'Você atingiu o limite de 2 imóveis em destaque. Remova o destaque de outro imóvel para adicionar este.',
      NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  -- Set new featured
  UPDATE public.imoveis
  SET is_featured = true,
      featured_since = v_now
  WHERE id = p_imovel_id
    AND corretor_id = v_user_id;

  RETURN QUERY SELECT true, false, 'Imóvel marcado como destaque ⭐', p_imovel_id, v_now, NULL::timestamptz;
END;
$function$;