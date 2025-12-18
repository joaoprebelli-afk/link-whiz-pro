-- Enforce 7-day lock for changing the sponsored property (Imóvel Patrocinado)

-- 1) RPC: single source of truth for setting/clearing featured property
CREATE OR REPLACE FUNCTION public.set_featured_imovel(p_imovel_id uuid DEFAULT NULL)
RETURNS TABLE(
  changed boolean,
  locked boolean,
  message text,
  current_featured_id uuid,
  featured_since timestamptz,
  next_change_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user_id uuid;
  v_now timestamptz := now();
  v_current_id uuid;
  v_current_since timestamptz;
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

  -- Current featured is defined by featured_since IS NOT NULL (source of truth)
  SELECT i.id, i.featured_since
  INTO v_current_id, v_current_since
  FROM public.imoveis i
  WHERE i.corretor_id = v_user_id
    AND i.featured_since IS NOT NULL
  ORDER BY i.featured_since DESC
  LIMIT 1;

  IF v_current_since IS NOT NULL THEN
    v_next := v_current_since + interval '7 days';
    IF v_now < v_next THEN
      v_remaining := v_next - v_now;
      v_days := floor(extract(epoch from v_remaining) / 86400);
      IF v_days >= 1 THEN
        RETURN QUERY SELECT false, true,
          format('Você poderá alterar o imóvel patrocinado em %s dia(s).', v_days),
          v_current_id, v_current_since, v_next;
        RETURN;
      END IF;

      v_hours := greatest(1, ceil(extract(epoch from v_remaining) / 3600)::int);
      RETURN QUERY SELECT false, true,
        format('Você poderá alterar o imóvel patrocinado em %s hora(s).', v_hours),
        v_current_id, v_current_since, v_next;
      RETURN;
    END IF;
  END IF;

  -- Allowed to change now (either no current featured, or cooldown passed)
  IF p_imovel_id IS NULL THEN
    -- Clear featured
    IF v_current_id IS NULL THEN
      RETURN QUERY SELECT false, false, 'Você não tem imóvel patrocinado no momento.', NULL, NULL, NULL;
      RETURN;
    END IF;

    UPDATE public.imoveis
    SET is_featured = false,
        featured_since = NULL
    WHERE corretor_id = v_user_id
      AND featured_since IS NOT NULL;

    RETURN QUERY SELECT true, false, 'Imóvel patrocinado removido.', NULL, NULL, NULL;
    RETURN;
  END IF;

  -- If trying to set the already-featured property, do nothing (do NOT reset featured_since)
  IF v_current_id IS NOT NULL AND p_imovel_id = v_current_id THEN
    RETURN QUERY SELECT false, false, 'Este imóvel já está patrocinado.', v_current_id, v_current_since, (v_current_since + interval '7 days');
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

  -- Clear any previous featured
  UPDATE public.imoveis
  SET is_featured = false,
      featured_since = NULL
  WHERE corretor_id = v_user_id
    AND featured_since IS NOT NULL;

  -- Set new featured
  UPDATE public.imoveis
  SET is_featured = true,
      featured_since = v_now
  WHERE id = p_imovel_id
    AND corretor_id = v_user_id;

  RETURN QUERY SELECT true, false, 'Imóvel marcado como patrocinado ⭐', p_imovel_id, v_now, (v_now + interval '7 days');
END;
$$;

-- 2) Trigger: block any direct UPDATEs that try to change featured fields during the lock window
CREATE OR REPLACE FUNCTION public.enforce_featured_imovel_lock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_now timestamptz := now();
  v_current_since timestamptz;
  v_next timestamptz;
  v_remaining interval;
  v_days int;
  v_hours int;
BEGIN
  -- Only enforce when featured fields are being changed
  IF (NEW.featured_since IS DISTINCT FROM OLD.featured_since)
     OR (NEW.is_featured IS DISTINCT FROM OLD.is_featured) THEN

    -- Source of truth: any row with featured_since NOT NULL defines current featured for the corretor
    SELECT i.featured_since
    INTO v_current_since
    FROM public.imoveis i
    WHERE i.corretor_id = COALESCE(NEW.corretor_id, OLD.corretor_id)
      AND i.featured_since IS NOT NULL
    ORDER BY i.featured_since DESC
    LIMIT 1;

    IF v_current_since IS NOT NULL THEN
      v_next := v_current_since + interval '7 days';
      IF v_now < v_next THEN
        v_remaining := v_next - v_now;
        v_days := floor(extract(epoch from v_remaining) / 86400);
        IF v_days >= 1 THEN
          RAISE EXCEPTION 'Você poderá alterar o imóvel patrocinado em % dia(s).', v_days;
        END IF;

        v_hours := greatest(1, ceil(extract(epoch from v_remaining) / 3600)::int);
        RAISE EXCEPTION 'Você poderá alterar o imóvel patrocinado em % hora(s).', v_hours;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_featured_imovel_lock ON public.imoveis;
CREATE TRIGGER trg_enforce_featured_imovel_lock
BEFORE UPDATE ON public.imoveis
FOR EACH ROW
EXECUTE FUNCTION public.enforce_featured_imovel_lock();
