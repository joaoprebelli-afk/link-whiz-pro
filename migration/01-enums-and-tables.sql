-- ============================================================
-- FILE 1: ENUMS AND TABLES (Base Schema)
-- Run this FIRST on a fresh Supabase instance
-- ============================================================

-- ============================================================
-- ENUMS
-- ============================================================

-- Drop existing enums if they exist
DROP TYPE IF EXISTS public.app_role CASCADE;
DROP TYPE IF EXISTS public.badge_type CASCADE;
DROP TYPE IF EXISTS public.imovel_status CASCADE;
DROP TYPE IF EXISTS public.lead_priority CASCADE;
DROP TYPE IF EXISTS public.link_type CASCADE;

-- Create enums
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TYPE public.badge_type AS ENUM ('destaque', 'verificado', 'vip');
CREATE TYPE public.imovel_status AS ENUM ('disponivel', 'vendido', 'em_negociacao');
CREATE TYPE public.lead_priority AS ENUM ('baixa', 'media', 'alta');
CREATE TYPE public.link_type AS ENUM ('primary', 'alias', 'vanity');

-- ============================================================
-- TABLES
-- ============================================================

-- Drop existing tables if they exist (in reverse dependency order)
DROP TABLE IF EXISTS public.featured_property_metrics CASCADE;
DROP TABLE IF EXISTS public.analytics CASCADE;
DROP TABLE IF EXISTS public.leads CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.review_links CASCADE;
DROP TABLE IF EXISTS public.imoveis CASCADE;
DROP TABLE IF EXISTS public.client_photos CASCADE;
DROP TABLE IF EXISTS public.push_tokens CASCADE;
DROP TABLE IF EXISTS public.links CASCADE;
DROP TABLE IF EXISTS public.feedbacks CASCADE;
DROP TABLE IF EXISTS public.campaigns CASCADE;
DROP TABLE IF EXISTS public.imobizap_care_contributions CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ============================================================
-- TABLE: profiles
-- ============================================================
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
    whatsapp_message text,
    contact_button_text text DEFAULT 'Falar com corretor'::text,
    redirect_url text,
    profissao text,
    gender text,
    redes jsonb,
    verified boolean DEFAULT false,
    badges jsonb DEFAULT '[]'::jsonb,
    badge_type public.badge_type,
    show_reviews boolean DEFAULT true,
    profile_completion_dismissed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: user_roles
-- ============================================================
CREATE TABLE public.user_roles (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role)
);

-- ============================================================
-- TABLE: links
-- ============================================================
CREATE TABLE public.links (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    slug text NOT NULL,
    whatsapp_number text NOT NULL,
    message text,
    email_profissional text,
    vcard_url text,
    alias text,
    target_path text,
    is_primary boolean NOT NULL DEFAULT false,
    type public.link_type NOT NULL DEFAULT 'primary'::link_type,
    is_verified boolean DEFAULT false,
    click_count integer NOT NULL DEFAULT 0,
    share_count integer DEFAULT 0,
    expires_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT links_slug_key UNIQUE (slug)
);

-- ============================================================
-- TABLE: analytics
-- ============================================================
CREATE TABLE public.analytics (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    link_id uuid NOT NULL,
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
    CONSTRAINT analytics_link_id_key UNIQUE (link_id)
);

-- ============================================================
-- TABLE: campaigns
-- ============================================================
CREATE TABLE public.campaigns (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    plan text NOT NULL,
    platform text,
    amount_invested numeric NOT NULL DEFAULT 0,
    fee numeric NOT NULL DEFAULT 0,
    budget numeric,
    impressions integer NOT NULL DEFAULT 0,
    clicks integer NOT NULL DEFAULT 0,
    leads integer NOT NULL DEFAULT 0,
    roi_estimated numeric NOT NULL DEFAULT 0,
    auto_generated boolean DEFAULT false,
    performance_metrics jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: feedbacks
-- ============================================================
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
    approved boolean DEFAULT false,
    reviewer_name text,
    reviewer_photo text,
    comment text,
    data_envio timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: imoveis
-- ============================================================
CREATE TABLE public.imoveis (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    titulo text NOT NULL,
    descricao text,
    tipo text NOT NULL,
    preco numeric NOT NULL,
    bairro text,
    cidade text,
    quartos integer,
    banheiros integer,
    metragem numeric,
    vagas integer,
    andar text,
    mobilia text,
    transporte_proximo text,
    condominio numeric,
    iptu numeric,
    walk_score integer,
    latitude numeric,
    longitude numeric,
    fotos text[] DEFAULT ARRAY[]::text[],
    foto_capa text,
    slug text,
    status public.imovel_status DEFAULT 'disponivel'::imovel_status,
    status_construcao text,
    vista text,
    condicao_geral text,
    caracteristicas_extras text[],
    entrega_prevista text,
    tags jsonb DEFAULT '[]'::jsonb,
    ativo boolean NOT NULL DEFAULT true,
    is_featured boolean DEFAULT false,
    featured_order integer,
    featured_since timestamp with time zone,
    featured_until timestamp with time zone,
    views_count integer DEFAULT 0,
    archived_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: leads
-- ============================================================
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
    priority public.lead_priority DEFAULT 'media'::lead_priority,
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
    prospect_date timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: review_links
-- ============================================================
CREATE TABLE public.review_links (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    token text NOT NULL DEFAULT (gen_random_uuid())::text,
    used boolean NOT NULL DEFAULT false,
    expires_at timestamp with time zone NOT NULL DEFAULT (now() + '7 days'::interval),
    auto_deleted_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: reviews
-- ============================================================
CREATE TABLE public.reviews (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    review_link_id uuid,
    reviewer_name text NOT NULL,
    reviewer_email text,
    reviewer_phone text,
    rating integer NOT NULL,
    comment text NOT NULL,
    photo_url text,
    corretor_response text,
    approved boolean NOT NULL DEFAULT false,
    anonymous boolean NOT NULL DEFAULT false,
    submitted_at timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT reviews_rating_check CHECK ((rating >= 1 AND rating <= 5))
);

-- ============================================================
-- TABLE: client_photos
-- ============================================================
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

-- ============================================================
-- TABLE: push_tokens
-- ============================================================
CREATE TABLE public.push_tokens (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    token text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: featured_property_metrics
-- ============================================================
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
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- TABLE: imobizap_care_contributions
-- ============================================================
CREATE TABLE public.imobizap_care_contributions (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    corretor_id uuid NOT NULL,
    amount numeric NOT NULL,
    payment_reference text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- ============================================================
-- End of File 1
-- ============================================================
