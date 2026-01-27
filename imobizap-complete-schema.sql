-- ============================================================
-- IMOBIZAP - COMPLETE DATABASE SCHEMA
-- Generated: 2026-01-27
-- For migration to new Supabase project
-- ============================================================

-- ============================================================
-- 1. ENUMS
-- ============================================================

CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TYPE public.badge_type AS ENUM ('destaque', 'verificado', 'vip');
CREATE TYPE public.imovel_status AS ENUM ('disponivel', 'vendido', 'em_negociacao');
CREATE TYPE public.lead_priority AS ENUM ('baixa', 'media', 'alta');
CREATE TYPE public.link_type AS ENUM ('primary', 'alias', 'vanity');

-- ============================================================
-- 2. TABLES
-- ============================================================

-- ------------------------------------------------------------
-- Table: profiles
-- ------------------------------------------------------------
CREATE TABLE public.profiles (
    id uuid NOT NULL PRIMARY KEY,
    email text NOT NULL,
    full_name text,
    avatar_url text,
    subscription_status text NOT NULL DEFAULT 'free'::text,
    subscription_expires_at timestamp with time zone,
    plan text DEFAULT 'gratuito'::text,
    creci text,
    areas_atuacao text[],
    segmentos text[],
    bio_text text,
    cidade text,
    profile_photo text,
    banner_photo text,
    headline text,
    response_time text,
    video_url text,
    whatsapp_number text,
    contact_button_text text DEFAULT 'Falar com corretor'::text,
    redirect_url text,
    profissao text,
    whatsapp_message text,
    gender text,
    redes jsonb,
    verified boolean DEFAULT false,
    badges jsonb DEFAULT '[]'::jsonb,
    show_reviews boolean DEFAULT true,
    badge_type public.badge_type,
    profile_completion_dismissed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- Table: links
-- ------------------------------------------------------------
CREATE TABLE public.links (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    slug text NOT NULL UNIQUE,
    whatsapp_number text NOT NULL,
    message text,
    email_profissional text,
    vcard_url text,
    alias text,
    target_path text,
    is_primary boolean NOT NULL DEFAULT false,
    expires_at timestamp with time zone,
    click_count integer NOT NULL DEFAULT 0,
    type public.link_type NOT NULL DEFAULT 'primary'::link_type,
    is_verified boolean DEFAULT false,
    share_count integer DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- Table: imoveis
-- ------------------------------------------------------------
CREATE TABLE public.imoveis (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    titulo text NOT NULL,
    descricao text,
    tipo text NOT NULL,
    preco numeric NOT NULL,
    bairro text,
    cidade text,
    fotos text[] DEFAULT ARRAY[]::text[],
    foto_capa text,
    quartos integer,
    banheiros integer,
    metragem numeric,
    vagas integer,
    andar text,
    mobilia text,
    transporte_proximo text,
    walk_score integer,
    condominio numeric,
    iptu numeric,
    slug text,
    status_construcao text,
    vista text,
    condicao_geral text,
    caracteristicas_extras text[],
    entrega_prevista text,
    ativo boolean NOT NULL DEFAULT true,
    is_featured boolean DEFAULT false,
    status public.imovel_status DEFAULT 'disponivel'::imovel_status,
    tags jsonb DEFAULT '[]'::jsonb,
    latitude numeric,
    longitude numeric,
    views_count integer DEFAULT 0,
    featured_until timestamp with time zone,
    featured_since timestamp with time zone,
    featured_order integer,
    archived_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT imoveis_corretor_id_fkey FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Table: leads
-- ------------------------------------------------------------
CREATE TABLE public.leads (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    imovel_id uuid,
    nome text NOT NULL,
    telefone text NOT NULL,
    mensagem_inicial text,
    origem text,
    origin_logo text,
    status text NOT NULL DEFAULT 'Novo'::text,
    observacoes text,
    interest text,
    auto_action text,
    follow_up_notes text,
    cidade text,
    bairro text,
    tipo_imovel text,
    budget numeric,
    valor_entrada numeric,
    financiamento_aprovado boolean DEFAULT false,
    last_contact_at timestamp with time zone,
    last_contacted_at timestamp with time zone,
    next_follow_up timestamp with time zone,
    priority public.lead_priority DEFAULT 'media'::lead_priority,
    prospect_date timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT leads_corretor_id_fkey FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT leads_imovel_id_fkey FOREIGN KEY (imovel_id) REFERENCES public.imoveis(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
-- Table: analytics
-- ------------------------------------------------------------
CREATE TABLE public.analytics (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    link_id uuid NOT NULL UNIQUE,
    profile_id uuid,
    alias text,
    total_page_views integer NOT NULL DEFAULT 0,
    whatsapp_clicks integer NOT NULL DEFAULT 0,
    vcard_downloads integer NOT NULL DEFAULT 0,
    badge_clicks integer NOT NULL DEFAULT 0,
    total_whatsapp_clicks integer DEFAULT 0,
    total_imovel_clicks integer DEFAULT 0,
    total_leads integer DEFAULT 0,
    last_view_at timestamp with time zone,
    last_utm_source text,
    period_start timestamp with time zone,
    period_end timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT analytics_link_id_fkey FOREIGN KEY (link_id) REFERENCES public.links(id) ON DELETE CASCADE,
    CONSTRAINT analytics_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
-- Table: reviews
-- ------------------------------------------------------------
CREATE TABLE public.reviews (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    review_link_id uuid,
    reviewer_name text NOT NULL,
    reviewer_email text,
    reviewer_phone text,
    rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment text NOT NULL,
    photo_url text,
    approved boolean NOT NULL DEFAULT false,
    anonymous boolean NOT NULL DEFAULT false,
    corretor_response text,
    submitted_at timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- Table: review_links
-- ------------------------------------------------------------
CREATE TABLE public.review_links (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    token text NOT NULL DEFAULT (gen_random_uuid())::text,
    expires_at timestamp with time zone NOT NULL DEFAULT (now() + '7 days'::interval),
    used boolean NOT NULL DEFAULT false,
    auto_deleted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add foreign key after review_links is created
ALTER TABLE public.reviews 
ADD CONSTRAINT reviews_review_link_id_fkey 
FOREIGN KEY (review_link_id) REFERENCES public.review_links(id) ON DELETE SET NULL;

-- ------------------------------------------------------------
-- Table: feedbacks
-- ------------------------------------------------------------
CREATE TABLE public.feedbacks (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    nome text NOT NULL,
    email text NOT NULL,
    plano text NOT NULL DEFAULT 'gratuito'::text,
    prosseguir text,
    melhorar text,
    faltando text,
    rating integer,
    reviewer_name text,
    reviewer_photo text,
    comment text,
    approved boolean DEFAULT false,
    data_envio timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- Table: campaigns
-- ------------------------------------------------------------
CREATE TABLE public.campaigns (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    plan text NOT NULL,
    platform text,
    amount_invested numeric NOT NULL DEFAULT 0,
    fee numeric NOT NULL DEFAULT 0,
    impressions integer NOT NULL DEFAULT 0,
    clicks integer NOT NULL DEFAULT 0,
    leads integer NOT NULL DEFAULT 0,
    roi_estimated numeric NOT NULL DEFAULT 0,
    budget numeric,
    auto_generated boolean DEFAULT false,
    performance_metrics jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT campaigns_corretor_id_fkey FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Table: featured_property_metrics
-- ------------------------------------------------------------
CREATE TABLE public.featured_property_metrics (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    imovel_id uuid NOT NULL,
    source text NOT NULL DEFAULT 'organic'::text,
    campaign_start_date timestamp with time zone NOT NULL DEFAULT now(),
    campaign_end_date timestamp with time zone,
    views integer NOT NULL DEFAULT 0,
    ad_clicks integer NOT NULL DEFAULT 0,
    whatsapp_clicks integer NOT NULL DEFAULT 0,
    leads_public integer NOT NULL DEFAULT 0,
    ad_spend numeric NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT featured_property_metrics_corretor_id_fkey FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
    CONSTRAINT featured_property_metrics_imovel_id_fkey FOREIGN KEY (imovel_id) REFERENCES public.imoveis(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Table: push_tokens
-- ------------------------------------------------------------
CREATE TABLE public.push_tokens (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    token text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT push_tokens_corretor_id_fkey FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Table: imobizap_care_contributions
-- ------------------------------------------------------------
CREATE TABLE public.imobizap_care_contributions (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    amount numeric NOT NULL,
    payment_reference text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT imobizap_care_contributions_corretor_id_fkey FOREIGN KEY (corretor_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- Table: client_photos
-- ------------------------------------------------------------
CREATE TABLE public.client_photos (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    photo_url text NOT NULL,
    client_name text,
    description text,
    display_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- Table: user_roles
-- ------------------------------------------------------------
CREATE TABLE public.user_roles (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role public.app_role NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- ============================================================
-- 3. VIEWS
-- ============================================================

-- ------------------------------------------------------------
-- View: public_reviews (PII masking)
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW public.public_reviews AS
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
    END AS reviewer_name
FROM public.reviews r
WHERE r.approved = true;

-- ============================================================
-- 4. INDEXES
-- ============================================================

-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Links indexes
CREATE INDEX IF NOT EXISTS idx_links_corretor_id ON public.links(corretor_id);
CREATE INDEX IF NOT EXISTS idx_links_slug ON public.links(slug);
CREATE INDEX IF NOT EXISTS idx_links_type ON public.links(type);

-- Imoveis indexes
CREATE INDEX IF NOT EXISTS idx_imoveis_corretor_id ON public.imoveis(corretor_id);
CREATE INDEX IF NOT EXISTS idx_imoveis_slug ON public.imoveis(slug);
CREATE INDEX IF NOT EXISTS idx_imoveis_ativo ON public.imoveis(ativo);
CREATE INDEX IF NOT EXISTS idx_imoveis_is_featured ON public.imoveis(is_featured);
CREATE INDEX IF NOT EXISTS idx_imoveis_status ON public.imoveis(status);

-- Leads indexes
CREATE INDEX IF NOT EXISTS idx_leads_corretor_id ON public.leads(corretor_id);
CREATE INDEX IF NOT EXISTS idx_leads_imovel_id ON public.leads(imovel_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at);

-- Analytics indexes
CREATE INDEX IF NOT EXISTS idx_analytics_link_id ON public.analytics(link_id);
CREATE INDEX IF NOT EXISTS idx_analytics_profile_id ON public.analytics(profile_id);

-- Reviews indexes
CREATE INDEX IF NOT EXISTS idx_reviews_corretor_id ON public.reviews(corretor_id);
CREATE INDEX IF NOT EXISTS idx_reviews_approved ON public.reviews(approved);

-- Review links indexes
CREATE INDEX IF NOT EXISTS idx_review_links_corretor_id ON public.review_links(corretor_id);
CREATE INDEX IF NOT EXISTS idx_review_links_token ON public.review_links(token);

-- Featured property metrics indexes
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_corretor_id ON public.featured_property_metrics(corretor_id);
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_imovel_id ON public.featured_property_metrics(imovel_id);

-- Push tokens indexes
CREATE INDEX IF NOT EXISTS idx_push_tokens_corretor_id ON public.push_tokens(corretor_id);

-- User roles indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- Client photos indexes
CREATE INDEX IF NOT EXISTS idx_client_photos_corretor_id ON public.client_photos(corretor_id);

-- ============================================================
-- 5. FUNCTIONS
-- ============================================================

-- ------------------------------------------------------------
-- Function: handle_new_user (trigger for auth.users)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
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

-- ------------------------------------------------------------
-- Function: update_updated_at_column
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: normalize_phone_number
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: sync_link_type
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: generate_imovel_slug
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: set_imovel_slug (trigger)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: has_role (security definer for RLS)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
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

-- ------------------------------------------------------------
-- Function: get_user_roles
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS public.app_role[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(role), ARRAY[]::app_role[])
  FROM public.user_roles
  WHERE user_id = _user_id
$$;

-- ------------------------------------------------------------
-- Function: get_plan_limits
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: can_create_link
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_create_link(p_user_id uuid, p_type public.link_type)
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
    IF v_limit = -1 THEN RETURN true; END IF;
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE corretor_id = p_user_id AND type = 'alias';
    RETURN v_current_count < v_limit;
    
  ELSIF p_type = 'vanity' THEN
    v_limit := (v_limits->>'vanity')::integer;
    IF v_limit = 0 THEN RETURN false; END IF;
    IF v_limit = -1 THEN RETURN true; END IF;
    SELECT COUNT(*) INTO v_current_count
    FROM public.links
    WHERE corretor_id = p_user_id AND type = 'vanity';
    RETURN v_current_count < v_limit;
  END IF;
  
  RETURN false;
END;
$$;

-- ------------------------------------------------------------
-- Function: suggest_unique_slug
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: get_link_by_slug
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: get_user_id_by_slug
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: get_public_link_and_profile
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(slug_text text, alias_text text DEFAULT NULL)
RETURNS TABLE(
  phone_number text, 
  message text, 
  vcard_url text, 
  type public.link_type, 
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

-- ------------------------------------------------------------
-- Function: increment_link_clicks
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: increment_page_views
-- ------------------------------------------------------------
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

  IF v_link_id IS NULL THEN RETURN; END IF;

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

-- ------------------------------------------------------------
-- Function: increment_whatsapp_clicks
-- ------------------------------------------------------------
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

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, whatsapp_clicks, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    whatsapp_clicks = public.analytics.whatsapp_clicks + 1,
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- ------------------------------------------------------------
-- Function: increment_vcard_downloads
-- ------------------------------------------------------------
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

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, vcard_downloads, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    vcard_downloads = public.analytics.vcard_downloads + 1,
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- ------------------------------------------------------------
-- Function: increment_badge_clicks
-- ------------------------------------------------------------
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

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, badge_clicks, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id)
  DO UPDATE SET
    badge_clicks = public.analytics.badge_clicks + 1,
    last_utm_source = COALESCE(utm_source_param, public.analytics.last_utm_source),
    updated_at = now();
END;
$$;

-- ------------------------------------------------------------
-- Function: increment_featured_property_metrics
-- ------------------------------------------------------------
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

  IF v_corretor_id IS NULL OR v_featured_since IS NULL THEN RETURN; END IF;

  SELECT id INTO v_metrics_id
  FROM public.featured_property_metrics
  WHERE corretor_id = v_corretor_id
    AND imovel_id = p_imovel_id
    AND campaign_start_date = v_featured_since
    AND campaign_end_date IS NULL;

  IF v_metrics_id IS NULL THEN
    INSERT INTO public.featured_property_metrics (corretor_id, imovel_id, campaign_start_date, source)
    VALUES (v_corretor_id, p_imovel_id, v_featured_since, COALESCE(NULLIF(p_source, ''), 'organic'))
    RETURNING id INTO v_metrics_id;
  END IF;

  IF p_metric_type = 'view' THEN
    UPDATE public.featured_property_metrics
    SET views = views + 1, updated_at = now(),
        source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  ELSIF p_metric_type = 'whatsapp_click' THEN
    UPDATE public.featured_property_metrics
    SET whatsapp_clicks = whatsapp_clicks + 1, updated_at = now(),
        source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  ELSIF p_metric_type = 'lead' THEN
    UPDATE public.featured_property_metrics
    SET leads_public = leads_public + 1, updated_at = now(),
        source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  END IF;
END;
$$;

-- ------------------------------------------------------------
-- Function: set_featured_imovel
-- ------------------------------------------------------------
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

  SELECT COUNT(*) INTO v_featured_count
  FROM public.imoveis i
  WHERE i.corretor_id = v_user_id AND i.is_featured = true;

  IF p_imovel_id IS NULL THEN
    UPDATE public.imoveis
    SET is_featured = false, featured_since = NULL
    WHERE id = (
      SELECT i.id FROM public.imoveis i
      WHERE i.corretor_id = v_user_id AND i.is_featured = true
      ORDER BY i.featured_since ASC LIMIT 1
    ) AND corretor_id = v_user_id;
    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT i.is_featured INTO v_is_already_featured
  FROM public.imoveis i WHERE i.id = p_imovel_id AND i.corretor_id = v_user_id;

  IF v_is_already_featured THEN
    UPDATE public.imoveis SET is_featured = false, featured_since = NULL
    WHERE id = p_imovel_id AND corretor_id = v_user_id;
    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  SELECT EXISTS(SELECT 1 FROM public.imoveis i WHERE i.id = p_imovel_id AND i.corretor_id = v_user_id) INTO v_target_exists;
  IF NOT v_target_exists THEN RAISE EXCEPTION 'Imóvel inválido.'; END IF;

  IF v_featured_count >= v_max_featured THEN
    RETURN QUERY SELECT false, false, 
      'Você atingiu o limite de 2 imóveis em destaque. Remova o destaque de outro imóvel para adicionar este.',
      NULL::uuid, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  UPDATE public.imoveis SET is_featured = true, featured_since = v_now
  WHERE id = p_imovel_id AND corretor_id = v_user_id;

  RETURN QUERY SELECT true, false, 'Imóvel marcado como destaque ⭐', p_imovel_id, v_now, NULL::timestamptz;
END;
$$;

-- ------------------------------------------------------------
-- Function: update_lead_status
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_lead_status(lead_id uuid, new_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.leads
  SET status = new_status, updated_at = now()
  WHERE id = lead_id AND corretor_id = auth.uid();
END;
$$;

-- ------------------------------------------------------------
-- Function: check_review_link_rate_limit
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- Function: auto_delete_expired_review_links
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auto_delete_expired_review_links()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE review_links
  SET auto_deleted_at = NOW()
  WHERE expires_at < (NOW() - INTERVAL '7 days')
    AND auto_deleted_at IS NULL;
END;
$$;

-- ============================================================
-- 6. TRIGGERS
-- ============================================================

-- Trigger: Create profile on new user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: Update updated_at on profiles
CREATE OR REPLACE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Update updated_at on imoveis
CREATE OR REPLACE TRIGGER update_imoveis_updated_at
  BEFORE UPDATE ON public.imoveis
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Update updated_at on leads
CREATE OR REPLACE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Update updated_at on analytics
CREATE OR REPLACE TRIGGER update_analytics_updated_at
  BEFORE UPDATE ON public.analytics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Update updated_at on featured_property_metrics
CREATE OR REPLACE TRIGGER update_featured_property_metrics_updated_at
  BEFORE UPDATE ON public.featured_property_metrics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Update updated_at on push_tokens
CREATE OR REPLACE TRIGGER update_push_tokens_updated_at
  BEFORE UPDATE ON public.push_tokens
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Update updated_at on client_photos
CREATE OR REPLACE TRIGGER update_client_photos_updated_at
  BEFORE UPDATE ON public.client_photos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger: Auto-generate imovel slug
CREATE OR REPLACE TRIGGER set_imovel_slug_trigger
  BEFORE INSERT OR UPDATE ON public.imoveis
  FOR EACH ROW EXECUTE FUNCTION public.set_imovel_slug();

-- Trigger: Sync link type with is_primary
CREATE OR REPLACE TRIGGER sync_link_type_trigger
  BEFORE INSERT OR UPDATE ON public.links
  FOR EACH ROW EXECUTE FUNCTION public.sync_link_type();

-- Trigger: Normalize phone numbers on links
CREATE OR REPLACE TRIGGER normalize_links_phone
  BEFORE INSERT OR UPDATE ON public.links
  FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_number();

-- Trigger: Normalize phone numbers on profiles
CREATE OR REPLACE TRIGGER normalize_profiles_phone
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_number();

-- Trigger: Normalize phone numbers on leads
CREATE OR REPLACE TRIGGER normalize_leads_phone
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.normalize_phone_number();

-- ============================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imoveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.featured_property_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imobizap_care_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- RLS: profiles
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can view own profile or public profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING ((auth.uid() = id) OR (EXISTS (
    SELECT 1 FROM links WHERE links.corretor_id = profiles.id 
    AND links.is_primary = true AND (links.expires_at IS NULL OR links.expires_at > now())
  )));

CREATE POLICY "Anonymous can view public profiles with active links" ON public.profiles
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM links WHERE links.corretor_id = profiles.id 
    AND links.is_primary = true AND (links.expires_at IS NULL OR links.expires_at > now())
  ));

-- ------------------------------------------------------------
-- RLS: links
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own links" ON public.links
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Users can insert their own links" ON public.links
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can update their own links" ON public.links
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Users can delete their own links" ON public.links
  FOR DELETE TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: imoveis
-- ------------------------------------------------------------
CREATE POLICY "Corretores can view their own properties" ON public.imoveis
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own properties" ON public.imoveis
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own properties" ON public.imoveis
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own properties" ON public.imoveis
  FOR DELETE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Imóveis ativos são visíveis publicamente" ON public.imoveis
  FOR SELECT TO anon, authenticated USING (ativo = true);

-- ------------------------------------------------------------
-- RLS: leads
-- ------------------------------------------------------------
CREATE POLICY "Corretores can view their own leads" ON public.leads
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own leads" ON public.leads
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own leads" ON public.leads
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own leads" ON public.leads
  FOR DELETE TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: analytics
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own analytics" ON public.analytics
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM links WHERE links.id = analytics.link_id AND links.corretor_id = auth.uid()
  ));

-- ------------------------------------------------------------
-- RLS: reviews
-- ------------------------------------------------------------
CREATE POLICY "Corretores podem ver seus próprios reviews" ON public.reviews
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem atualizar seus próprios reviews" ON public.reviews
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Qualquer pessoa pode criar review com link válido" ON public.reviews
  FOR INSERT TO authenticated, anon WITH CHECK (true);

-- ------------------------------------------------------------
-- RLS: review_links
-- ------------------------------------------------------------
CREATE POLICY "Corretores podem criar seus próprios links" ON public.review_links
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Public can validate active review tokens" ON public.review_links
  FOR SELECT TO anon, authenticated USING ((used = false) AND (expires_at > now()));

CREATE POLICY "Corretores podem ver seus próprios links" ON public.review_links
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Public can mark review token used once" ON public.review_links
  FOR UPDATE TO anon, authenticated
  USING ((used = false) AND (expires_at > now()))
  WITH CHECK (used = true);

-- ------------------------------------------------------------
-- RLS: feedbacks
-- ------------------------------------------------------------
CREATE POLICY "Users can create their own feedbacks" ON public.feedbacks
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can view their own feedbacks" ON public.feedbacks
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: campaigns
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own campaigns" ON public.campaigns
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Users can create their own campaigns" ON public.campaigns
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can update their own campaigns" ON public.campaigns
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Users can delete their own campaigns" ON public.campaigns
  FOR DELETE TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: featured_property_metrics
-- ------------------------------------------------------------
CREATE POLICY "Corretores podem ver suas próprias métricas de patrocinado" ON public.featured_property_metrics
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem inserir suas próprias métricas" ON public.featured_property_metrics
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem atualizar suas próprias métricas" ON public.featured_property_metrics
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: push_tokens
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own push tokens" ON public.push_tokens
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Users can insert their own push tokens" ON public.push_tokens
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can update their own push tokens" ON public.push_tokens
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Users can delete their own push tokens" ON public.push_tokens
  FOR DELETE TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: imobizap_care_contributions
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own contributions" ON public.imobizap_care_contributions
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

-- ------------------------------------------------------------
-- RLS: client_photos
-- ------------------------------------------------------------
CREATE POLICY "Corretores can view their own photos" ON public.client_photos
  FOR SELECT TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own photos" ON public.client_photos
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own photos" ON public.client_photos
  FOR UPDATE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own photos" ON public.client_photos
  FOR DELETE TO authenticated USING (auth.uid() = corretor_id);

CREATE POLICY "Active photos are publicly visible" ON public.client_photos
  FOR SELECT TO anon, authenticated USING (is_active = true);

-- ------------------------------------------------------------
-- RLS: user_roles
-- ------------------------------------------------------------
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert roles" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles" ON public.user_roles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles" ON public.user_roles
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============================================================
-- 8. STORAGE BUCKETS AND POLICIES
-- ============================================================

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('vcards', 'vcards', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('imoveis', 'imoveis', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('review-photos', 'review-photos', true) ON CONFLICT DO NOTHING;

-- Storage policies: avatars bucket
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies: imoveis bucket
CREATE POLICY "Property images are publicly accessible" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'imoveis');

CREATE POLICY "Users can upload property images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'imoveis' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update property images" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'imoveis' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete property images" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'imoveis' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies: vcards bucket
CREATE POLICY "VCards are publicly accessible" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'vcards');

CREATE POLICY "Users can upload their own vcard" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vcards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own vcard" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'vcards' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own vcard" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'vcards' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage policies: review-photos bucket
CREATE POLICY "Review photos are publicly accessible" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'review-photos');

CREATE POLICY "Anyone can upload review photos" ON storage.objects
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'review-photos');

-- ============================================================
-- END OF SCHEMA
-- ============================================================
