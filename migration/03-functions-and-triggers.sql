-- ============================================================
-- FILE 3: FUNCTIONS, TRIGGERS, AND VIEWS
-- Run this THIRD after foreign-keys-and-indexes.sql
-- ============================================================

-- ============================================================
-- UTILITY FUNCTIONS
-- ============================================================

-- Function: update_updated_at_column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Function: normalize_phone_number
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'links' THEN
    IF NEW.whatsapp_number IS NOT NULL THEN
      NEW.whatsapp_number := regexp_replace(NEW.whatsapp_number, '[^0-9+]', '', 'g');
    END IF;
  ELSIF TG_TABLE_NAME = 'profiles' THEN
    IF NEW.whatsapp_number IS NOT NULL THEN
      NEW.whatsapp_number := regexp_replace(NEW.whatsapp_number, '[^0-9+]', '', 'g');
    END IF;
  ELSIF TG_TABLE_NAME = 'leads' THEN
    IF NEW.telefone IS NOT NULL THEN
      NEW.telefone := regexp_replace(NEW.telefone, '[^0-9+]', '', 'g');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Function: sync_link_type
CREATE OR REPLACE FUNCTION public.sync_link_type()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.type = 'primary' THEN
    NEW.is_primary := true;
  ELSE
    NEW.is_primary := false;
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================
-- AUTH FUNCTIONS
-- ============================================================

-- Function: handle_new_user (creates profile on signup)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id, 
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- ============================================================
-- ROLE FUNCTIONS (SECURITY DEFINER to prevent RLS recursion)
-- ============================================================

-- Function: has_role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function: get_user_roles
CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS app_role[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(role), ARRAY[]::app_role[])
  FROM public.user_roles
  WHERE user_id = _user_id
$$;

-- ============================================================
-- PLAN FUNCTIONS
-- ============================================================

-- Function: get_plan_limits
CREATE OR REPLACE FUNCTION public.get_plan_limits(user_plan text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN CASE user_plan
    WHEN 'free' THEN '{"aliases": 0, "vanity": 0}'::jsonb
    WHEN 'starter' THEN '{"aliases": 2, "vanity": 0}'::jsonb
    WHEN 'pro' THEN '{"aliases": 5, "vanity": 1}'::jsonb
    WHEN 'master' THEN '{"aliases": -1, "vanity": 5}'::jsonb
    ELSE '{"aliases": 0, "vanity": 0}'::jsonb
  END;
END;
$$;

-- Function: can_create_link
CREATE OR REPLACE FUNCTION public.can_create_link(p_user_id uuid, p_type link_type)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_plan text;
  v_limits jsonb;
  v_current_count integer;
  v_limit integer;
BEGIN
  SELECT plan INTO v_user_plan
  FROM public.profiles
  WHERE id = p_user_id;
  
  IF v_user_plan IS NULL THEN
    v_user_plan := 'free';
  END IF;
  
  v_limits := public.get_plan_limits(v_user_plan);
  
  IF p_type = 'primary' THEN
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE corretor_id = p_user_id AND type = 'primary';
    
    RETURN v_current_count = 0;
    
  ELSIF p_type = 'alias' THEN
    v_limit := (v_limits->>'aliases')::integer;
    
    IF v_limit = -1 THEN
      RETURN true;
    END IF;
    
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE corretor_id = p_user_id AND type = 'alias';
    
    RETURN v_current_count < v_limit;
    
  ELSIF p_type = 'vanity' THEN
    v_limit := (v_limits->>'vanity')::integer;
    
    IF v_limit = 0 THEN
      RETURN false;
    END IF;
    
    IF v_limit = -1 THEN
      RETURN true;
    END IF;
    
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE corretor_id = p_user_id AND type = 'vanity';
    
    RETURN v_current_count < v_limit;
  END IF;
  
  RETURN false;
END;
$$;

-- ============================================================
-- LINK FUNCTIONS
-- ============================================================

-- Function: get_link_by_slug
CREATE OR REPLACE FUNCTION public.get_link_by_slug(slug_text text)
RETURNS TABLE(phone_number text, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    l.whatsapp_number as phone_number,
    l.message
  FROM public.links as l
  WHERE l.slug = slug_text
    AND (l.expires_at IS NULL OR l.expires_at > now());
END;
$$;

-- Function: get_user_id_by_slug
CREATE OR REPLACE FUNCTION public.get_user_id_by_slug(slug_text text, alias_text text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_corretor_id uuid;
BEGIN
  IF alias_text IS NOT NULL THEN
    SELECT l.corretor_id INTO v_corretor_id
    FROM public.links l
    WHERE l.slug = slug_text
      AND l.alias = alias_text
      AND l.type = 'alias'
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  ELSE
    SELECT l.corretor_id INTO v_corretor_id
    FROM public.links l
    WHERE l.slug = slug_text
      AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  END IF;
  RETURN v_corretor_id;
END;
$$;

-- Function: get_public_link_and_profile
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(slug_text text, alias_text text DEFAULT NULL)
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
  gender text,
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
SET search_path = public
AS $$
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
      p.gender,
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
    JOIN public.profiles p ON p.id = l.corretor_id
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
      p.gender,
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
    JOIN public.profiles p ON p.id = l.corretor_id
    WHERE l.slug = slug_text
      AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now())
    LIMIT 1;
  END IF;
END;
$$;

-- Function: increment_link_clicks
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

-- Function: suggest_unique_slug
CREATE OR REPLACE FUNCTION public.suggest_unique_slug(p_base_slug text, p_first_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_suggested_slug text;
  v_exists boolean;
BEGIN
  v_suggested_slug := p_base_slug || '-' || lower(p_first_name);
  
  SELECT EXISTS(
    SELECT 1 FROM public.links 
    WHERE slug = v_suggested_slug 
    AND type IN ('primary', 'vanity')
  ) INTO v_exists;
  
  IF v_exists THEN
    v_suggested_slug := v_suggested_slug || '-' || floor(random() * 1000)::text;
  END IF;
  
  RETURN v_suggested_slug;
END;
$$;

-- ============================================================
-- ANALYTICS FUNCTIONS
-- ============================================================

-- Function: increment_page_views (with UTM support)
CREATE OR REPLACE FUNCTION public.increment_page_views(link_slug text, link_alias text DEFAULT NULL, utm_source_param text DEFAULT NULL)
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

  INSERT INTO public.analytics (link_id, alias, total_page_views, last_view_at, last_utm_source)
  VALUES (v_link_id, link_alias, 1, now(), utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    total_page_views = public.analytics.total_page_views + 1,
    last_view_at = now(),
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- Function: increment_whatsapp_clicks (with UTM support)
CREATE OR REPLACE FUNCTION public.increment_whatsapp_clicks(link_slug text, link_alias text DEFAULT NULL, utm_source_param text DEFAULT NULL)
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

  INSERT INTO public.analytics (link_id, alias, whatsapp_clicks, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    whatsapp_clicks = public.analytics.whatsapp_clicks + 1,
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- Function: increment_vcard_downloads (with UTM support)
CREATE OR REPLACE FUNCTION public.increment_vcard_downloads(link_slug text, link_alias text DEFAULT NULL, utm_source_param text DEFAULT NULL)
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

  INSERT INTO public.analytics (link_id, alias, vcard_downloads, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    vcard_downloads = public.analytics.vcard_downloads + 1,
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- Function: increment_badge_clicks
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

-- ============================================================
-- IMOVEIS FUNCTIONS
-- ============================================================

-- Function: generate_imovel_slug
CREATE OR REPLACE FUNCTION public.generate_imovel_slug(p_titulo text, p_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_base_slug text;
  v_slug text;
  v_counter integer := 1;
  v_exists boolean;
BEGIN
  v_base_slug := lower(trim(p_titulo));
  v_base_slug := regexp_replace(v_base_slug, '[^a-z0-9\s-]', '', 'g');
  v_base_slug := regexp_replace(v_base_slug, '\s+', '-', 'g');
  v_base_slug := regexp_replace(v_base_slug, '-+', '-', 'g');
  v_base_slug := trim(both '-' from v_base_slug);
  v_base_slug := substring(v_base_slug from 1 for 50);
  
  v_slug := v_base_slug;
  
  LOOP
    SELECT EXISTS(
      SELECT 1 FROM public.imoveis 
      WHERE slug = v_slug AND id != p_id
    ) INTO v_exists;
    
    EXIT WHEN NOT v_exists;
    
    v_slug := v_base_slug || '-' || v_counter;
    v_counter := v_counter + 1;
  END LOOP;
  
  RETURN v_slug;
END;
$$;

-- Function: set_imovel_slug (trigger function)
CREATE OR REPLACE FUNCTION public.set_imovel_slug()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' OR (TG_OP = 'UPDATE' AND OLD.titulo != NEW.titulo) THEN
    NEW.slug := public.generate_imovel_slug(NEW.titulo, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

-- Function: set_featured_imovel
CREATE OR REPLACE FUNCTION public.set_featured_imovel(p_imovel_id uuid DEFAULT NULL)
RETURNS TABLE(
  changed boolean, 
  locked boolean, 
  message text, 
  current_featured_id uuid, 
  featured_since timestamp with time zone, 
  next_change_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  SELECT COUNT(*)
  INTO v_featured_count
  FROM public.imoveis i
  WHERE i.corretor_id = v_user_id
    AND i.is_featured = true;

  IF p_imovel_id IS NULL THEN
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

  SELECT i.is_featured
  INTO v_is_already_featured
  FROM public.imoveis i
  WHERE i.id = p_imovel_id
    AND i.corretor_id = v_user_id;

  IF v_is_already_featured THEN
    UPDATE public.imoveis
    SET is_featured = false,
        featured_since = NULL
    WHERE id = p_imovel_id
      AND corretor_id = v_user_id;

    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.imoveis i
    WHERE i.id = p_imovel_id
      AND i.corretor_id = v_user_id
  ) INTO v_target_exists;

  IF NOT v_target_exists THEN
    RAISE EXCEPTION 'Imóvel inválido.';
  END IF;

  IF v_featured_count >= v_max_featured THEN
    RETURN QUERY SELECT false, false, 
      'Você atingiu o limite de 2 imóveis em destaque. Remova o destaque de outro imóvel para adicionar este.',
      NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  UPDATE public.imoveis
  SET is_featured = true,
      featured_since = v_now
  WHERE id = p_imovel_id
    AND corretor_id = v_user_id;

  RETURN QUERY SELECT true, false, 'Imóvel marcado como destaque ⭐', p_imovel_id, v_now, NULL::timestamptz;
END;
$$;

-- Function: increment_featured_property_metrics
CREATE OR REPLACE FUNCTION public.increment_featured_property_metrics(p_imovel_id uuid, p_metric_type text, p_source text DEFAULT 'organic')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_corretor_id uuid;
  v_featured_since timestamptz;
  v_metrics_id uuid;
BEGIN
  SELECT corretor_id, featured_since
  INTO v_corretor_id, v_featured_since
  FROM public.imoveis
  WHERE id = p_imovel_id
    AND featured_since IS NOT NULL
    AND ativo = true;

  IF v_corretor_id IS NULL OR v_featured_since IS NULL THEN
    RETURN;
  END IF;

  SELECT id INTO v_metrics_id
  FROM public.featured_property_metrics
  WHERE corretor_id = v_corretor_id
    AND imovel_id = p_imovel_id
    AND campaign_start_date = v_featured_since
    AND campaign_end_date IS NULL;

  IF v_metrics_id IS NULL THEN
    INSERT INTO public.featured_property_metrics (
      corretor_id,
      imovel_id,
      campaign_start_date,
      source
    )
    VALUES (
      v_corretor_id,
      p_imovel_id,
      v_featured_since,
      COALESCE(NULLIF(p_source, ''), 'organic')
    )
    RETURNING id INTO v_metrics_id;
  END IF;

  IF p_metric_type = 'view' THEN
    UPDATE public.featured_property_metrics
    SET views = views + 1,
        updated_at = now(),
        source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;

  ELSIF p_metric_type = 'whatsapp_click' THEN
    UPDATE public.featured_property_metrics
    SET whatsapp_clicks = whatsapp_clicks + 1,
        updated_at = now(),
        source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;

  ELSIF p_metric_type = 'lead' THEN
    UPDATE public.featured_property_metrics
    SET leads_public = leads_public + 1,
        updated_at = now(),
        source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  END IF;
END;
$$;

-- ============================================================
-- LEADS FUNCTIONS
-- ============================================================

-- Function: update_lead_status
CREATE OR REPLACE FUNCTION public.update_lead_status(lead_id uuid, new_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.leads
  SET 
    status = new_status,
    updated_at = now()
  WHERE id = lead_id
    AND corretor_id = auth.uid();
END;
$$;

-- ============================================================
-- REVIEW FUNCTIONS
-- ============================================================

-- Function: check_review_link_rate_limit
CREATE OR REPLACE FUNCTION public.check_review_link_rate_limit(p_corretor_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM public.review_links
  WHERE corretor_id = p_corretor_id
    AND created_at > now() - interval '24 hours';
  
  RETURN v_count < 5;
END;
$$;

-- Function: auto_delete_expired_review_links
CREATE OR REPLACE FUNCTION public.auto_delete_expired_review_links()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE review_links
  SET auto_deleted_at = NOW()
  WHERE 
    expires_at < (NOW() - INTERVAL '7 days')
    AND auto_deleted_at IS NULL;
END;
$$;

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Trigger: profiles updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: imoveis updated_at
DROP TRIGGER IF EXISTS update_imoveis_updated_at ON public.imoveis;
CREATE TRIGGER update_imoveis_updated_at
  BEFORE UPDATE ON public.imoveis
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: leads updated_at
DROP TRIGGER IF EXISTS update_leads_updated_at ON public.leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: analytics updated_at
DROP TRIGGER IF EXISTS update_analytics_updated_at ON public.analytics;
CREATE TRIGGER update_analytics_updated_at
  BEFORE UPDATE ON public.analytics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: client_photos updated_at
DROP TRIGGER IF EXISTS update_client_photos_updated_at ON public.client_photos;
CREATE TRIGGER update_client_photos_updated_at
  BEFORE UPDATE ON public.client_photos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: push_tokens updated_at
DROP TRIGGER IF EXISTS update_push_tokens_updated_at ON public.push_tokens;
CREATE TRIGGER update_push_tokens_updated_at
  BEFORE UPDATE ON public.push_tokens
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: featured_property_metrics updated_at
DROP TRIGGER IF EXISTS update_featured_property_metrics_updated_at ON public.featured_property_metrics;
CREATE TRIGGER update_featured_property_metrics_updated_at
  BEFORE UPDATE ON public.featured_property_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: imoveis slug generation
DROP TRIGGER IF EXISTS set_imovel_slug_trigger ON public.imoveis;
CREATE TRIGGER set_imovel_slug_trigger
  BEFORE INSERT OR UPDATE ON public.imoveis
  FOR EACH ROW
  EXECUTE FUNCTION public.set_imovel_slug();

-- Trigger: sync link type with is_primary
DROP TRIGGER IF EXISTS sync_link_type_trigger ON public.links;
CREATE TRIGGER sync_link_type_trigger
  BEFORE INSERT OR UPDATE ON public.links
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_link_type();

-- Trigger: normalize phone numbers on links
DROP TRIGGER IF EXISTS normalize_links_phone ON public.links;
CREATE TRIGGER normalize_links_phone
  BEFORE INSERT OR UPDATE ON public.links
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_phone_number();

-- Trigger: normalize phone numbers on profiles
DROP TRIGGER IF EXISTS normalize_profiles_phone ON public.profiles;
CREATE TRIGGER normalize_profiles_phone
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_phone_number();

-- Trigger: normalize phone numbers on leads
DROP TRIGGER IF EXISTS normalize_leads_phone ON public.leads;
CREATE TRIGGER normalize_leads_phone
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_phone_number();

-- Trigger: create profile on new user signup (auth.users)
-- Note: This trigger is on auth.users which requires superuser access
-- Run this separately in the Supabase dashboard SQL editor:
/*
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
*/

-- ============================================================
-- VIEWS
-- ============================================================

-- View: public_reviews (PII masking for public display)
DROP VIEW IF EXISTS public.public_reviews;
CREATE VIEW public.public_reviews AS
SELECT 
  r.id,
  r.corretor_id,
  r.rating,
  r.comment,
  r.photo_url,
  r.corretor_response,
  r.approved,
  r.anonymous,
  r.submitted_at,
  r.created_at,
  CASE 
    WHEN r.anonymous = true THEN 'Cliente'
    ELSE r.reviewer_name
  END as reviewer_name
FROM public.reviews r
WHERE r.approved = true;

-- Grant access to the view
GRANT SELECT ON public.public_reviews TO anon, authenticated;

-- ============================================================
-- End of File 3
-- ============================================================
