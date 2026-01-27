-- ============================================================================
-- IMOBIZAP - MIGRAÇÃO INCREMENTAL
-- Contém apenas: FKs, Índices, View, Functions, Triggers, RLS, Storage
-- NÃO recria enums nem tabelas (já existem)
-- ============================================================================

-- ============================================================================
-- 1. FOREIGN KEYS FALTANTES
-- ============================================================================

-- client_photos.corretor_id -> profiles
ALTER TABLE public.client_photos 
DROP CONSTRAINT IF EXISTS client_photos_corretor_id_fkey;

ALTER TABLE public.client_photos 
ADD CONSTRAINT client_photos_corretor_id_fkey 
FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- feedbacks.corretor_id -> profiles
ALTER TABLE public.feedbacks 
DROP CONSTRAINT IF EXISTS feedbacks_corretor_id_fkey;

ALTER TABLE public.feedbacks 
ADD CONSTRAINT feedbacks_corretor_id_fkey 
FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- links.corretor_id -> profiles
ALTER TABLE public.links 
DROP CONSTRAINT IF EXISTS links_corretor_id_fkey;

ALTER TABLE public.links 
ADD CONSTRAINT links_corretor_id_fkey 
FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- review_links.corretor_id -> profiles
ALTER TABLE public.review_links 
DROP CONSTRAINT IF EXISTS review_links_corretor_id_fkey;

ALTER TABLE public.review_links 
ADD CONSTRAINT review_links_corretor_id_fkey 
FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- reviews.corretor_id -> profiles
ALTER TABLE public.reviews 
DROP CONSTRAINT IF EXISTS reviews_corretor_id_fkey;

ALTER TABLE public.reviews 
ADD CONSTRAINT reviews_corretor_id_fkey 
FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- user_roles.user_id -> auth.users (ajustar CASCADE)
ALTER TABLE public.user_roles 
DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;

ALTER TABLE public.user_roles 
ADD CONSTRAINT user_roles_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Unique constraint para user_roles
ALTER TABLE public.user_roles 
DROP CONSTRAINT IF EXISTS user_roles_user_id_role_key;

ALTER TABLE public.user_roles 
ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);

-- ============================================================================
-- 2. ÍNDICES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_analytics_link_id ON public.analytics(link_id);
CREATE INDEX IF NOT EXISTS idx_analytics_profile_id ON public.analytics(profile_id);

CREATE INDEX IF NOT EXISTS idx_campaigns_corretor_id ON public.campaigns(corretor_id);

CREATE INDEX IF NOT EXISTS idx_client_photos_corretor_id ON public.client_photos(corretor_id);
CREATE INDEX IF NOT EXISTS idx_client_photos_display_order ON public.client_photos(display_order);

CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_corretor_id ON public.featured_property_metrics(corretor_id);
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_imovel_id ON public.featured_property_metrics(imovel_id);

CREATE INDEX IF NOT EXISTS idx_feedbacks_corretor_id ON public.feedbacks(corretor_id);

CREATE INDEX IF NOT EXISTS idx_imoveis_corretor_id ON public.imoveis(corretor_id);
CREATE INDEX IF NOT EXISTS idx_imoveis_slug ON public.imoveis(slug);
CREATE INDEX IF NOT EXISTS idx_imoveis_ativo ON public.imoveis(ativo);
CREATE INDEX IF NOT EXISTS idx_imoveis_is_featured ON public.imoveis(is_featured);
CREATE INDEX IF NOT EXISTS idx_imoveis_featured_order ON public.imoveis(featured_order);

CREATE INDEX IF NOT EXISTS idx_leads_corretor_id ON public.leads(corretor_id);
CREATE INDEX IF NOT EXISTS idx_leads_imovel_id ON public.leads(imovel_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_links_corretor_id ON public.links(corretor_id);
CREATE INDEX IF NOT EXISTS idx_links_slug ON public.links(slug);
CREATE INDEX IF NOT EXISTS idx_links_type ON public.links(type);
CREATE INDEX IF NOT EXISTS idx_links_is_primary ON public.links(is_primary);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

CREATE INDEX IF NOT EXISTS idx_push_tokens_corretor_id ON public.push_tokens(corretor_id);

CREATE INDEX IF NOT EXISTS idx_review_links_corretor_id ON public.review_links(corretor_id);
CREATE INDEX IF NOT EXISTS idx_review_links_token ON public.review_links(token);

CREATE INDEX IF NOT EXISTS idx_reviews_corretor_id ON public.reviews(corretor_id);
CREATE INDEX IF NOT EXISTS idx_reviews_approved ON public.reviews(approved);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

CREATE INDEX IF NOT EXISTS idx_imobizap_care_contributions_corretor_id ON public.imobizap_care_contributions(corretor_id);

-- ============================================================================
-- 3. VIEW public_reviews (PII masking)
-- ============================================================================

DROP VIEW IF EXISTS public.public_reviews;

CREATE VIEW public.public_reviews AS
SELECT 
  r.id,
  r.corretor_id,
  r.rating,
  r.comment,
  r.photo_url,
  r.approved,
  r.anonymous,
  r.corretor_response,
  r.submitted_at,
  r.created_at,
  CASE 
    WHEN r.anonymous = true THEN 'Cliente'
    ELSE r.reviewer_name
  END as reviewer_name
FROM public.reviews r
WHERE r.approved = true;

-- ============================================================================
-- 4. FUNÇÕES
-- ============================================================================

-- 4.1 handle_new_user() - Cria profile ao criar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    new.id, 
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$;

-- 4.2 update_updated_at_column() - Atualiza updated_at automaticamente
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

-- 4.3 normalize_phone_number() - Normaliza números de telefone
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS trigger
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

-- 4.4 sync_link_type() - Sincroniza is_primary com type
CREATE OR REPLACE FUNCTION public.sync_link_type()
RETURNS trigger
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

-- 4.5 generate_imovel_slug() - Gera slug único para imóvel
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

-- 4.6 set_imovel_slug() - Trigger function para slug de imóvel
CREATE OR REPLACE FUNCTION public.set_imovel_slug()
RETURNS trigger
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

-- 4.7 has_role() - Verifica se usuário tem role específica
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

-- 4.8 get_user_roles() - Retorna array de roles do usuário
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

-- 4.9 get_plan_limits() - Retorna limites do plano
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

-- 4.10 can_create_link() - Verifica se pode criar link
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

-- 4.11 suggest_unique_slug() - Sugere slug único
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

-- 4.12 get_link_by_slug() - Busca link por slug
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
  FROM
    public.links as l
  WHERE
    l.slug = slug_text
    AND (l.expires_at IS NULL OR l.expires_at > now());
END;
$$;

-- 4.13 get_user_id_by_slug() - Busca user_id por slug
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

-- 4.14 get_public_link_and_profile() - Busca link e profile para página pública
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

-- 4.15 increment_link_clicks() - Incrementa cliques no link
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

-- 4.16 increment_page_views() - Incrementa visualizações (3 overloads)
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

-- 4.17 increment_whatsapp_clicks() - Incrementa cliques WhatsApp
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

-- 4.18 increment_vcard_downloads() - Incrementa downloads vCard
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

-- 4.19 increment_badge_clicks() - Incrementa cliques no badge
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

-- 4.20 increment_featured_property_metrics() - Métricas de imóvel patrocinado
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
        source = CASE 
          WHEN p_source = 'meta_ads' THEN 'meta_ads'
          ELSE source
        END
    WHERE id = v_metrics_id;

  ELSIF p_metric_type = 'whatsapp_click' THEN
    UPDATE public.featured_property_metrics
    SET whatsapp_clicks = whatsapp_clicks + 1,
        updated_at = now(),
        source = CASE 
          WHEN p_source = 'meta_ads' THEN 'meta_ads'
          ELSE source
        END
    WHERE id = v_metrics_id;

  ELSIF p_metric_type = 'lead' THEN
    UPDATE public.featured_property_metrics
    SET leads_public = leads_public + 1,
        updated_at = now(),
        source = CASE 
          WHEN p_source = 'meta_ads' THEN 'meta_ads'
          ELSE source
        END
    WHERE id = v_metrics_id;
  END IF;
END;
$$;

-- 4.21 set_featured_imovel() - Define imóvel em destaque
CREATE OR REPLACE FUNCTION public.set_featured_imovel(p_imovel_id uuid DEFAULT NULL)
RETURNS TABLE(changed boolean, locked boolean, message text, current_featured_id uuid, featured_since timestamp with time zone, next_change_at timestamp with time zone)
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

-- 4.22 update_lead_status() - Atualiza status do lead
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

-- 4.23 check_review_link_rate_limit() - Verifica rate limit de review links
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

-- 4.24 auto_delete_expired_review_links() - Limpa review links expirados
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

-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================

-- 5.1 Trigger para criar profile ao criar usuário
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5.2 Triggers para updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_imoveis_updated_at ON public.imoveis;
CREATE TRIGGER update_imoveis_updated_at
  BEFORE UPDATE ON public.imoveis
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_leads_updated_at ON public.leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_analytics_updated_at ON public.analytics;
CREATE TRIGGER update_analytics_updated_at
  BEFORE UPDATE ON public.analytics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_push_tokens_updated_at ON public.push_tokens;
CREATE TRIGGER update_push_tokens_updated_at
  BEFORE UPDATE ON public.push_tokens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_client_photos_updated_at ON public.client_photos;
CREATE TRIGGER update_client_photos_updated_at
  BEFORE UPDATE ON public.client_photos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_featured_property_metrics_updated_at ON public.featured_property_metrics;
CREATE TRIGGER update_featured_property_metrics_updated_at
  BEFORE UPDATE ON public.featured_property_metrics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5.3 Trigger para gerar slug de imóvel
DROP TRIGGER IF EXISTS set_imovel_slug_trigger ON public.imoveis;
CREATE TRIGGER set_imovel_slug_trigger
  BEFORE INSERT OR UPDATE ON public.imoveis
  FOR EACH ROW EXECUTE FUNCTION public.set_imovel_slug();

-- 5.4 Trigger para sincronizar link type
DROP TRIGGER IF EXISTS sync_link_type_trigger ON public.links;
CREATE TRIGGER sync_link_type_trigger
  BEFORE INSERT OR UPDATE ON public.links
  FOR EACH ROW EXECUTE FUNCTION public.sync_link_type();

-- 5.5 Triggers para normalizar telefone
DROP TRIGGER IF EXISTS normalize_links_phone ON public.links;
CREATE TRIGGER normalize_links_phone
  BEFORE INSERT OR UPDATE ON public.links
  FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_number();

DROP TRIGGER IF EXISTS normalize_profiles_phone ON public.profiles;
CREATE TRIGGER normalize_profiles_phone
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_number();

DROP TRIGGER IF EXISTS normalize_leads_phone ON public.leads;
CREATE TRIGGER normalize_leads_phone
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_number();

-- ============================================================================
-- 6. RLS POLICIES
-- ============================================================================

-- 6.1 Habilitar RLS em todas as tabelas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imoveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.featured_property_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imobizap_care_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 6.2 PROFILES policies
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Anonymous can view public profiles with active links" ON public.profiles;
CREATE POLICY "Anonymous can view public profiles with active links" ON public.profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM links
      WHERE links.corretor_id = profiles.id
        AND links.is_primary = true
        AND (links.expires_at IS NULL OR links.expires_at > now())
    )
  );

-- 6.3 LINKS policies
DROP POLICY IF EXISTS "Users can view their own links" ON public.links;
CREATE POLICY "Users can view their own links" ON public.links
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can insert their own links" ON public.links;
CREATE POLICY "Users can insert their own links" ON public.links
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can update their own links" ON public.links;
CREATE POLICY "Users can update their own links" ON public.links
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can delete their own links" ON public.links;
CREATE POLICY "Users can delete their own links" ON public.links
  FOR DELETE USING (auth.uid() = corretor_id);

-- 6.4 IMOVEIS policies
DROP POLICY IF EXISTS "Corretores can view their own properties" ON public.imoveis;
CREATE POLICY "Corretores can view their own properties" ON public.imoveis
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can create their own properties" ON public.imoveis;
CREATE POLICY "Corretores can create their own properties" ON public.imoveis
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can update their own properties" ON public.imoveis;
CREATE POLICY "Corretores can update their own properties" ON public.imoveis
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can delete their own properties" ON public.imoveis;
CREATE POLICY "Corretores can delete their own properties" ON public.imoveis
  FOR DELETE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Imóveis ativos são visíveis publicamente" ON public.imoveis;
CREATE POLICY "Imóveis ativos são visíveis publicamente" ON public.imoveis
  FOR SELECT USING (ativo = true);

-- 6.5 LEADS policies
DROP POLICY IF EXISTS "Corretores can view their own leads" ON public.leads;
CREATE POLICY "Corretores can view their own leads" ON public.leads
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can create their own leads" ON public.leads;
CREATE POLICY "Corretores can create their own leads" ON public.leads
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can update their own leads" ON public.leads;
CREATE POLICY "Corretores can update their own leads" ON public.leads
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can delete their own leads" ON public.leads;
CREATE POLICY "Corretores can delete their own leads" ON public.leads
  FOR DELETE USING (auth.uid() = corretor_id);

-- 6.6 ANALYTICS policies
DROP POLICY IF EXISTS "Users can view their own analytics" ON public.analytics;
CREATE POLICY "Users can view their own analytics" ON public.analytics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM links
      WHERE links.id = analytics.link_id
        AND links.corretor_id = auth.uid()
    )
  );

-- 6.7 REVIEWS policies
DROP POLICY IF EXISTS "Corretores podem ver seus próprios reviews" ON public.reviews;
CREATE POLICY "Corretores podem ver seus próprios reviews" ON public.reviews
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem atualizar seus próprios reviews" ON public.reviews;
CREATE POLICY "Corretores podem atualizar seus próprios reviews" ON public.reviews
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Qualquer pessoa pode criar review com link válido" ON public.reviews;
CREATE POLICY "Qualquer pessoa pode criar review com link válido" ON public.reviews
  FOR INSERT WITH CHECK (true);

-- 6.8 REVIEW_LINKS policies
DROP POLICY IF EXISTS "Corretores podem criar seus próprios links" ON public.review_links;
CREATE POLICY "Corretores podem criar seus próprios links" ON public.review_links
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem ver seus próprios links" ON public.review_links;
CREATE POLICY "Corretores podem ver seus próprios links" ON public.review_links
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Public can validate active review tokens" ON public.review_links;
CREATE POLICY "Public can validate active review tokens" ON public.review_links
  FOR SELECT USING (used = false AND expires_at > now());

DROP POLICY IF EXISTS "Public can mark review token used once" ON public.review_links;
CREATE POLICY "Public can mark review token used once" ON public.review_links
  FOR UPDATE USING (used = false AND expires_at > now())
  WITH CHECK (used = true);

-- 6.9 FEEDBACKS policies
DROP POLICY IF EXISTS "Users can view their own feedbacks" ON public.feedbacks;
CREATE POLICY "Users can view their own feedbacks" ON public.feedbacks
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can create their own feedbacks" ON public.feedbacks;
CREATE POLICY "Users can create their own feedbacks" ON public.feedbacks
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

-- 6.10 CAMPAIGNS policies
DROP POLICY IF EXISTS "Users can view their own campaigns" ON public.campaigns;
CREATE POLICY "Users can view their own campaigns" ON public.campaigns
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can create their own campaigns" ON public.campaigns;
CREATE POLICY "Users can create their own campaigns" ON public.campaigns
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can update their own campaigns" ON public.campaigns;
CREATE POLICY "Users can update their own campaigns" ON public.campaigns
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can delete their own campaigns" ON public.campaigns;
CREATE POLICY "Users can delete their own campaigns" ON public.campaigns
  FOR DELETE USING (auth.uid() = corretor_id);

-- 6.11 PUSH_TOKENS policies
DROP POLICY IF EXISTS "Users can view their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can view their own push tokens" ON public.push_tokens
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can insert their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can insert their own push tokens" ON public.push_tokens
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can update their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can update their own push tokens" ON public.push_tokens
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can delete their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can delete their own push tokens" ON public.push_tokens
  FOR DELETE USING (auth.uid() = corretor_id);

-- 6.12 CLIENT_PHOTOS policies
DROP POLICY IF EXISTS "Corretores can view their own photos" ON public.client_photos;
CREATE POLICY "Corretores can view their own photos" ON public.client_photos
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can create their own photos" ON public.client_photos;
CREATE POLICY "Corretores can create their own photos" ON public.client_photos
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can update their own photos" ON public.client_photos;
CREATE POLICY "Corretores can update their own photos" ON public.client_photos
  FOR UPDATE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can delete their own photos" ON public.client_photos;
CREATE POLICY "Corretores can delete their own photos" ON public.client_photos
  FOR DELETE USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Active photos are publicly visible" ON public.client_photos;
CREATE POLICY "Active photos are publicly visible" ON public.client_photos
  FOR SELECT USING (is_active = true);

-- 6.13 FEATURED_PROPERTY_METRICS policies
DROP POLICY IF EXISTS "Corretores podem ver suas próprias métricas de patrocinado" ON public.featured_property_metrics;
CREATE POLICY "Corretores podem ver suas próprias métricas de patrocinado" ON public.featured_property_metrics
  FOR SELECT USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem inserir suas próprias métricas" ON public.featured_property_metrics;
CREATE POLICY "Corretores podem inserir suas próprias métricas" ON public.featured_property_metrics
  FOR INSERT WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem atualizar suas próprias métricas" ON public.featured_property_metrics;
CREATE POLICY "Corretores podem atualizar suas próprias métricas" ON public.featured_property_metrics
  FOR UPDATE USING (auth.uid() = corretor_id);

-- 6.14 IMOBIZAP_CARE_CONTRIBUTIONS policies
DROP POLICY IF EXISTS "Users can view their own contributions" ON public.imobizap_care_contributions;
CREATE POLICY "Users can view their own contributions" ON public.imobizap_care_contributions
  FOR SELECT USING (auth.uid() = corretor_id);

-- 6.15 USER_ROLES policies
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
CREATE POLICY "Admins can insert roles" ON public.user_roles
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update roles" ON public.user_roles;
CREATE POLICY "Admins can update roles" ON public.user_roles
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;
CREATE POLICY "Admins can delete roles" ON public.user_roles
  FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- 7. STORAGE BUCKETS E POLICIES
-- ============================================================================

-- 7.1 Criar buckets (ignora se já existir)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  ('imoveis', 'imoveis', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  ('vcards', 'vcards', true, 1048576, ARRAY['text/vcard', 'text/x-vcard']),
  ('review-photos', 'review-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- 7.2 Storage policies - AVATARS
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 7.3 Storage policies - IMOVEIS
DROP POLICY IF EXISTS "Property images are publicly accessible" ON storage.objects;
CREATE POLICY "Property images are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'imoveis');

DROP POLICY IF EXISTS "Users can upload property images" ON storage.objects;
CREATE POLICY "Users can upload property images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'imoveis' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update property images" ON storage.objects;
CREATE POLICY "Users can update property images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'imoveis' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete property images" ON storage.objects;
CREATE POLICY "Users can delete property images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'imoveis' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 7.4 Storage policies - VCARDS
DROP POLICY IF EXISTS "vCards are publicly accessible" ON storage.objects;
CREATE POLICY "vCards are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'vcards');

DROP POLICY IF EXISTS "Users can upload their own vCard" ON storage.objects;
CREATE POLICY "Users can upload their own vCard" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'vcards' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update their own vCard" ON storage.objects;
CREATE POLICY "Users can update their own vCard" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'vcards' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete their own vCard" ON storage.objects;
CREATE POLICY "Users can delete their own vCard" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'vcards' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 7.5 Storage policies - REVIEW-PHOTOS
DROP POLICY IF EXISTS "Review photos are publicly accessible" ON storage.objects;
CREATE POLICY "Review photos are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'review-photos');

DROP POLICY IF EXISTS "Anyone can upload review photos" ON storage.objects;
CREATE POLICY "Anyone can upload review photos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'review-photos');

-- ============================================================================
-- FIM DA MIGRAÇÃO INCREMENTAL
-- ============================================================================
