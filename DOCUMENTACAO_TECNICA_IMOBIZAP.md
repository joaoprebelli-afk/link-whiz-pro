# Documentação Técnica Completa - ImobiZap

> **Versão:** 2.0  
> **Data:** 2026-01-26  
> **Propósito:** Migração para Supabase próprio

---

## Sumário

1. [Database Schema](#1-database-schema)
2. [RLS Policies](#2-rls-policies)
3. [Edge Functions](#3-edge-functions)
4. [Webhooks](#4-webhooks)
5. [Storage Buckets](#5-storage-buckets)
6. [Authentication](#6-authentication)
7. [Variáveis de Ambiente](#7-variáveis-de-ambiente)
8. [Integrações Externas](#8-integrações-externas)
9. [Fluxos Principais](#9-fluxos-principais)

---

## 1. DATABASE SCHEMA

### 1.1 Enums Customizados

```sql
-- Tipos de badge para corretores
CREATE TYPE public.badge_type AS ENUM ('destaque', 'verificado', 'vip');

-- Status do imóvel
CREATE TYPE public.imovel_status AS ENUM ('disponivel', 'vendido', 'em_negociacao');

-- Prioridade de leads
CREATE TYPE public.lead_priority AS ENUM ('baixa', 'media', 'alta');

-- Tipos de links
CREATE TYPE public.link_type AS ENUM ('primary', 'alias', 'vanity');
```

### 1.2 Tabelas

#### profiles
Perfis dos corretores (usuários).

```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  subscription_status TEXT NOT NULL DEFAULT 'free',
  subscription_expires_at TIMESTAMPTZ,
  plan TEXT DEFAULT 'gratuito',
  creci TEXT,
  areas_atuacao TEXT[],
  segmentos TEXT[],
  bio_text TEXT,
  cidade TEXT,
  profile_photo TEXT,
  banner_photo TEXT,
  headline TEXT,
  response_time TEXT,
  video_url TEXT,
  whatsapp_number TEXT,
  whatsapp_message TEXT,
  contact_button_text TEXT DEFAULT 'Falar com corretor',
  redirect_url TEXT,
  profissao TEXT,
  gender TEXT,
  redes JSONB,
  verified BOOLEAN DEFAULT false,
  badges JSONB DEFAULT '[]'::jsonb,
  badge_type badge_type,
  show_reviews BOOLEAN DEFAULT true,
  profile_completion_dismissed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### links
Links públicos dos corretores (slugs).

```sql
CREATE TABLE public.links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  whatsapp_number TEXT NOT NULL,
  message TEXT,
  email_profissional TEXT,
  vcard_url TEXT,
  alias TEXT,
  target_path TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  type link_type NOT NULL DEFAULT 'primary',
  is_verified BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ,
  click_count INTEGER NOT NULL DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices
CREATE UNIQUE INDEX links_slug_idx ON public.links(slug);
CREATE INDEX links_corretor_id_idx ON public.links(corretor_id);
CREATE INDEX links_type_idx ON public.links(type);
```

#### imoveis
Imóveis cadastrados pelos corretores.

```sql
CREATE TABLE public.imoveis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT NOT NULL,
  preco NUMERIC NOT NULL,
  bairro TEXT,
  cidade TEXT,
  quartos INTEGER,
  banheiros INTEGER,
  metragem NUMERIC,
  vagas INTEGER,
  andar TEXT,
  mobilia TEXT,
  transporte_proximo TEXT,
  walk_score INTEGER,
  condominio NUMERIC,
  iptu NUMERIC,
  foto_capa TEXT,
  fotos TEXT[] DEFAULT ARRAY[]::text[],
  slug TEXT,
  status imovel_status DEFAULT 'disponivel',
  status_construcao TEXT,
  vista TEXT,
  condicao_geral TEXT,
  caracteristicas_extras TEXT[],
  entrega_prevista TEXT,
  tags JSONB DEFAULT '[]'::jsonb,
  latitude NUMERIC,
  longitude NUMERIC,
  ativo BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  featured_since TIMESTAMPTZ,
  featured_until TIMESTAMPTZ,
  featured_order INTEGER,
  views_count INTEGER DEFAULT 0,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX imoveis_corretor_id_idx ON public.imoveis(corretor_id);
CREATE INDEX imoveis_slug_idx ON public.imoveis(slug);
CREATE INDEX imoveis_ativo_idx ON public.imoveis(ativo);
CREATE INDEX imoveis_is_featured_idx ON public.imoveis(is_featured);
```

#### leads
Leads captados pelos corretores.

```sql
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  imovel_id UUID REFERENCES public.imoveis(id) ON DELETE SET NULL,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  mensagem_inicial TEXT,
  origem TEXT,
  status TEXT NOT NULL DEFAULT 'Novo',
  observacoes TEXT,
  cidade TEXT,
  bairro TEXT,
  tipo_imovel TEXT,
  budget NUMERIC,
  valor_entrada NUMERIC,
  financiamento_aprovado BOOLEAN DEFAULT false,
  interest TEXT,
  auto_action TEXT,
  origin_logo TEXT,
  priority lead_priority DEFAULT 'media',
  prospect_date TIMESTAMPTZ DEFAULT now(),
  last_contact_at TIMESTAMPTZ,
  last_contacted_at TIMESTAMPTZ,
  next_follow_up TIMESTAMPTZ,
  follow_up_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX leads_corretor_id_idx ON public.leads(corretor_id);
CREATE INDEX leads_status_idx ON public.leads(status);
CREATE INDEX leads_created_at_idx ON public.leads(created_at DESC);
```

#### analytics
Métricas de visualização e interação.

```sql
CREATE TABLE public.analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id UUID NOT NULL UNIQUE REFERENCES public.links(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id),
  alias TEXT,
  total_page_views INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks INTEGER NOT NULL DEFAULT 0,
  vcard_downloads INTEGER NOT NULL DEFAULT 0,
  badge_clicks INTEGER NOT NULL DEFAULT 0,
  total_whatsapp_clicks INTEGER DEFAULT 0,
  total_imovel_clicks INTEGER DEFAULT 0,
  total_leads INTEGER DEFAULT 0,
  last_view_at TIMESTAMPTZ,
  last_utm_source TEXT,
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índice único para upsert
CREATE UNIQUE INDEX analytics_link_id_idx ON public.analytics(link_id);
```

#### featured_property_metrics
Métricas específicas de imóveis patrocinados.

```sql
CREATE TABLE public.featured_property_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  imovel_id UUID NOT NULL REFERENCES public.imoveis(id) ON DELETE CASCADE,
  campaign_start_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  campaign_end_date TIMESTAMPTZ,
  views INTEGER NOT NULL DEFAULT 0,
  ad_clicks INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks INTEGER NOT NULL DEFAULT 0,
  leads_public INTEGER NOT NULL DEFAULT 0,
  ad_spend NUMERIC NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'organic',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### reviews
Avaliações de clientes.

```sql
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  review_link_id UUID REFERENCES public.review_links(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  reviewer_name TEXT NOT NULL,
  reviewer_email TEXT,
  reviewer_phone TEXT,
  photo_url TEXT,
  anonymous BOOLEAN NOT NULL DEFAULT false,
  approved BOOLEAN NOT NULL DEFAULT false,
  corretor_response TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### review_links
Tokens para envio de reviews.

```sql
CREATE TABLE public.review_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  used BOOLEAN NOT NULL DEFAULT false,
  auto_deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX review_links_token_idx ON public.review_links(token);
```

#### public_reviews (VIEW)
View pública que oculta dados sensíveis (PII) de reviews.

```sql
CREATE VIEW public.public_reviews 
WITH (security_invoker = on) AS
SELECT 
  id,
  corretor_id,
  rating,
  comment,
  CASE 
    WHEN anonymous = true THEN 'Anônimo'
    ELSE reviewer_name
  END as reviewer_name,
  photo_url,
  anonymous,
  approved,
  corretor_response,
  submitted_at,
  created_at
FROM public.reviews
WHERE approved = true;
-- NOTA: Exclui reviewer_email e reviewer_phone para proteção de PII
```

#### push_tokens
Tokens de push notification.

```sql
CREATE TABLE public.push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX push_tokens_corretor_id_idx ON public.push_tokens(corretor_id);
```

#### campaigns
Campanhas de marketing (para uso futuro).

```sql
CREATE TABLE public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan TEXT NOT NULL,
  platform TEXT,
  amount_invested NUMERIC NOT NULL DEFAULT 0,
  fee NUMERIC NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  leads INTEGER NOT NULL DEFAULT 0,
  roi_estimated NUMERIC NOT NULL DEFAULT 0,
  budget NUMERIC,
  auto_generated BOOLEAN DEFAULT false,
  performance_metrics JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### feedbacks
Feedbacks internos dos corretores sobre a plataforma.

```sql
CREATE TABLE public.feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  plano TEXT NOT NULL DEFAULT 'gratuito',
  rating INTEGER,
  comment TEXT,
  prosseguir TEXT,
  melhorar TEXT,
  faltando TEXT,
  reviewer_name TEXT,
  reviewer_photo TEXT,
  approved BOOLEAN DEFAULT false,
  data_envio TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### client_photos
Fotos de clientes satisfeitos (social proof).

```sql
CREATE TABLE public.client_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  client_name TEXT,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### imobizap_care_contributions
Contribuições sociais (10% do plano Pro).

```sql
CREATE TABLE public.imobizap_care_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índice para idempotência
CREATE UNIQUE INDEX care_payment_ref_idx ON public.imobizap_care_contributions(payment_reference);
```

### 1.3 Triggers

```sql
-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Aplicar trigger nas tabelas
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_imoveis_updated_at BEFORE UPDATE ON public.imoveis FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_analytics_updated_at BEFORE UPDATE ON public.analytics FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger para gerar slug de imóvel automaticamente
CREATE OR REPLACE FUNCTION public.set_imovel_slug()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' OR (TG_OP = 'UPDATE' AND OLD.titulo != NEW.titulo) THEN
    NEW.slug := public.generate_imovel_slug(NEW.titulo, NEW.id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER set_imovel_slug_trigger BEFORE INSERT OR UPDATE ON public.imoveis FOR EACH ROW EXECUTE FUNCTION set_imovel_slug();

-- Trigger para sincronizar type e is_primary em links
CREATE OR REPLACE FUNCTION public.sync_link_type()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'primary' THEN
    NEW.is_primary := true;
  ELSE
    NEW.is_primary := false;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER sync_link_type_trigger BEFORE INSERT OR UPDATE ON public.links FOR EACH ROW EXECUTE FUNCTION sync_link_type();

-- Trigger para normalizar números de telefone
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER normalize_phone_links BEFORE INSERT OR UPDATE ON public.links FOR EACH ROW EXECUTE FUNCTION normalize_phone_number();
CREATE TRIGGER normalize_phone_profiles BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION normalize_phone_number();
CREATE TRIGGER normalize_phone_leads BEFORE INSERT OR UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION normalize_phone_number();
```

### 1.4 Database Functions

```sql
-- Criar perfil automaticamente ao criar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger no auth.users (executar no Supabase Dashboard > SQL Editor)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Verificar limites do plano
CREATE OR REPLACE FUNCTION public.get_plan_limits(user_plan TEXT)
RETURNS JSONB AS $$
BEGIN
  RETURN CASE user_plan
    WHEN 'free' THEN '{"aliases": 0, "vanity": 0}'::jsonb
    WHEN 'starter' THEN '{"aliases": 2, "vanity": 0}'::jsonb
    WHEN 'pro' THEN '{"aliases": 5, "vanity": 1}'::jsonb
    WHEN 'master' THEN '{"aliases": -1, "vanity": 5}'::jsonb
    ELSE '{"aliases": 0, "vanity": 0}'::jsonb
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Verificar se pode criar link
CREATE OR REPLACE FUNCTION public.can_create_link(p_user_id UUID, p_type link_type)
RETURNS BOOLEAN AS $$
DECLARE
  v_user_plan TEXT;
  v_limits JSONB;
  v_current_count INTEGER;
  v_limit INTEGER;
BEGIN
  SELECT plan INTO v_user_plan FROM public.profiles WHERE id = p_user_id;
  IF v_user_plan IS NULL THEN v_user_plan := 'free'; END IF;
  
  v_limits := public.get_plan_limits(v_user_plan);
  
  IF p_type = 'primary' THEN
    SELECT COUNT(*) INTO v_current_count FROM public.links WHERE corretor_id = p_user_id AND type = 'primary';
    RETURN v_current_count = 0;
  ELSIF p_type = 'alias' THEN
    v_limit := (v_limits->>'aliases')::INTEGER;
    IF v_limit = -1 THEN RETURN true; END IF;
    SELECT COUNT(*) INTO v_current_count FROM public.links WHERE corretor_id = p_user_id AND type = 'alias';
    RETURN v_current_count < v_limit;
  ELSIF p_type = 'vanity' THEN
    v_limit := (v_limits->>'vanity')::INTEGER;
    IF v_limit = 0 THEN RETURN false; END IF;
    IF v_limit = -1 THEN RETURN true; END IF;
    SELECT COUNT(*) INTO v_current_count FROM public.links WHERE corretor_id = p_user_id AND type = 'vanity';
    RETURN v_current_count < v_limit;
  END IF;
  RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Gerar slug único para imóvel
CREATE OR REPLACE FUNCTION public.generate_imovel_slug(p_titulo TEXT, p_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_base_slug TEXT;
  v_slug TEXT;
  v_counter INTEGER := 1;
  v_exists BOOLEAN;
BEGIN
  v_base_slug := lower(trim(p_titulo));
  v_base_slug := regexp_replace(v_base_slug, '[^a-z0-9\s-]', '', 'g');
  v_base_slug := regexp_replace(v_base_slug, '\s+', '-', 'g');
  v_base_slug := regexp_replace(v_base_slug, '-+', '-', 'g');
  v_base_slug := trim(both '-' from v_base_slug);
  v_base_slug := substring(v_base_slug from 1 for 50);
  
  v_slug := v_base_slug;
  
  LOOP
    SELECT EXISTS(SELECT 1 FROM public.imoveis WHERE slug = v_slug AND id != p_id) INTO v_exists;
    EXIT WHEN NOT v_exists;
    v_slug := v_base_slug || '-' || v_counter;
    v_counter := v_counter + 1;
  END LOOP;
  
  RETURN v_slug;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Sugerir slug único
CREATE OR REPLACE FUNCTION public.suggest_unique_slug(p_base_slug TEXT, p_first_name TEXT)
RETURNS TEXT AS $$
DECLARE
  v_suggested_slug TEXT;
  v_exists BOOLEAN;
BEGIN
  v_suggested_slug := p_base_slug || '-' || lower(p_first_name);
  
  SELECT EXISTS(
    SELECT 1 FROM public.links 
    WHERE slug = v_suggested_slug AND type IN ('primary', 'vanity')
  ) INTO v_exists;
  
  IF v_exists THEN
    v_suggested_slug := v_suggested_slug || '-' || floor(random() * 1000)::TEXT;
  END IF;
  
  RETURN v_suggested_slug;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Incrementar page views
CREATE OR REPLACE FUNCTION public.increment_page_views(
  link_slug TEXT, 
  link_alias TEXT DEFAULT NULL, 
  utm_source_param TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_link_id UUID;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id FROM public.links 
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id FROM public.links 
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now()) LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, total_page_views, last_view_at, last_utm_source)
  VALUES (v_link_id, link_alias, 1, now(), utm_source_param)
  ON CONFLICT (link_id) DO UPDATE SET
    total_page_views = analytics.total_page_views + 1,
    last_view_at = now(),
    last_utm_source = COALESCE(utm_source_param, analytics.last_utm_source),
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Incrementar WhatsApp clicks
CREATE OR REPLACE FUNCTION public.increment_whatsapp_clicks(
  link_slug TEXT, 
  link_alias TEXT DEFAULT NULL,
  utm_source_param TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_link_id UUID;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id FROM public.links 
    WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id FROM public.links 
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now()) LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, whatsapp_clicks, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id) DO UPDATE SET
    whatsapp_clicks = analytics.whatsapp_clicks + 1,
    last_utm_source = COALESCE(utm_source_param, analytics.last_utm_source),
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Incrementar badge clicks
CREATE OR REPLACE FUNCTION public.increment_badge_clicks(
  link_slug TEXT, 
  link_alias TEXT DEFAULT NULL, 
  utm_source_param TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_link_id UUID;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id FROM public.links WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id FROM public.links 
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now()) LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, badge_clicks, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id) DO UPDATE SET
    badge_clicks = analytics.badge_clicks + 1,
    last_utm_source = COALESCE(utm_source_param, analytics.last_utm_source),
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Incrementar vCard downloads
CREATE OR REPLACE FUNCTION public.increment_vcard_downloads(
  link_slug TEXT, 
  link_alias TEXT DEFAULT NULL,
  utm_source_param TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_link_id UUID;
BEGIN
  IF link_alias IS NOT NULL THEN
    SELECT id INTO v_link_id FROM public.links WHERE slug = link_slug AND alias = link_alias AND type = 'alias';
  ELSE
    SELECT id INTO v_link_id FROM public.links 
    WHERE slug = link_slug AND (type IN ('primary', 'vanity') OR type IS NULL)
      AND (expires_at IS NULL OR expires_at > now()) LIMIT 1;
  END IF;

  IF v_link_id IS NULL THEN RETURN; END IF;

  INSERT INTO public.analytics (link_id, alias, vcard_downloads, last_utm_source)
  VALUES (v_link_id, link_alias, 1, utm_source_param)
  ON CONFLICT (link_id) DO UPDATE SET
    vcard_downloads = analytics.vcard_downloads + 1,
    last_utm_source = COALESCE(utm_source_param, analytics.last_utm_source),
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Buscar dados públicos do link e perfil
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(
  slug_text TEXT, 
  alias_text TEXT DEFAULT NULL
)
RETURNS TABLE(
  phone_number TEXT, message TEXT, vcard_url TEXT, type link_type, target_path TEXT,
  slug TEXT, full_name TEXT, avatar_url TEXT, cidade TEXT, plan TEXT, creci TEXT,
  gender TEXT, areas_atuacao TEXT[], segmentos TEXT[], bio_text TEXT, redes JSONB,
  profile_photo TEXT, banner_photo TEXT, headline TEXT, verified BOOLEAN,
  response_time TEXT, video_url TEXT, badges JSONB, whatsapp_number TEXT,
  badge_type TEXT, profile_id UUID
) AS $$
BEGIN
  IF alias_text IS NOT NULL THEN
    RETURN QUERY
    SELECT l.whatsapp_number, l.message, l.vcard_url, l.type, l.target_path, l.slug,
      p.full_name, p.avatar_url, p.cidade, p.plan, p.creci, p.gender, p.areas_atuacao,
      p.segmentos, p.bio_text, p.redes, p.profile_photo, p.banner_photo, p.headline,
      p.verified, p.response_time, p.video_url, p.badges, p.whatsapp_number,
      p.badge_type::TEXT, p.id
    FROM public.links l JOIN public.profiles p ON p.id = l.corretor_id
    WHERE l.slug = slug_text AND l.alias = alias_text AND l.type = 'alias'
      AND (l.expires_at IS NULL OR l.expires_at > now()) LIMIT 1;
  ELSE
    RETURN QUERY
    SELECT l.whatsapp_number, l.message, l.vcard_url, l.type, l.target_path, l.slug,
      p.full_name, p.avatar_url, p.cidade, p.plan, p.creci, p.gender, p.areas_atuacao,
      p.segmentos, p.bio_text, p.redes, p.profile_photo, p.banner_photo, p.headline,
      p.verified, p.response_time, p.video_url, p.badges, p.whatsapp_number,
      p.badge_type::TEXT, p.id
    FROM public.links l JOIN public.profiles p ON p.id = l.corretor_id
    WHERE l.slug = slug_text AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now()) LIMIT 1;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Obter user_id por slug
CREATE OR REPLACE FUNCTION public.get_user_id_by_slug(
  slug_text TEXT, 
  alias_text TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_corretor_id UUID;
BEGIN
  IF alias_text IS NOT NULL THEN
    SELECT l.corretor_id INTO v_corretor_id FROM public.links l
    WHERE l.slug = slug_text AND l.alias = alias_text AND l.type = 'alias'
      AND (l.expires_at IS NULL OR l.expires_at > now()) LIMIT 1;
  ELSE
    SELECT l.corretor_id INTO v_corretor_id FROM public.links l
    WHERE l.slug = slug_text AND (l.type IN ('primary','vanity') OR l.type IS NULL)
      AND (l.expires_at IS NULL OR l.expires_at > now()) LIMIT 1;
  END IF;
  RETURN v_corretor_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Atualizar status do lead
CREATE OR REPLACE FUNCTION public.update_lead_status(lead_id UUID, new_status TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE public.leads SET status = new_status, updated_at = now()
  WHERE id = lead_id AND corretor_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Incrementar métricas de imóvel patrocinado
CREATE OR REPLACE FUNCTION public.increment_featured_property_metrics(
  p_imovel_id UUID, 
  p_metric_type TEXT, 
  p_source TEXT DEFAULT 'organic'
)
RETURNS VOID AS $$
DECLARE
  v_corretor_id UUID;
  v_featured_since TIMESTAMPTZ;
  v_metrics_id UUID;
BEGIN
  SELECT corretor_id, featured_since INTO v_corretor_id, v_featured_since
  FROM public.imoveis WHERE id = p_imovel_id AND featured_since IS NOT NULL AND ativo = true;

  IF v_corretor_id IS NULL OR v_featured_since IS NULL THEN RETURN; END IF;

  SELECT id INTO v_metrics_id FROM public.featured_property_metrics
  WHERE corretor_id = v_corretor_id AND imovel_id = p_imovel_id
    AND campaign_start_date = v_featured_since AND campaign_end_date IS NULL;

  IF v_metrics_id IS NULL THEN
    INSERT INTO public.featured_property_metrics (corretor_id, imovel_id, campaign_start_date, source)
    VALUES (v_corretor_id, p_imovel_id, v_featured_since, COALESCE(NULLIF(p_source, ''), 'organic'))
    RETURNING id INTO v_metrics_id;
  END IF;

  IF p_metric_type = 'view' THEN
    UPDATE public.featured_property_metrics SET views = views + 1, updated_at = now(),
      source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  ELSIF p_metric_type = 'whatsapp_click' THEN
    UPDATE public.featured_property_metrics SET whatsapp_clicks = whatsapp_clicks + 1, updated_at = now(),
      source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  ELSIF p_metric_type = 'lead' THEN
    UPDATE public.featured_property_metrics SET leads_public = leads_public + 1, updated_at = now(),
      source = CASE WHEN p_source = 'meta_ads' THEN 'meta_ads' ELSE source END
    WHERE id = v_metrics_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Definir imóvel como destaque
CREATE OR REPLACE FUNCTION public.set_featured_imovel(p_imovel_id UUID DEFAULT NULL)
RETURNS TABLE(
  changed BOOLEAN, locked BOOLEAN, message TEXT, current_featured_id UUID,
  featured_since TIMESTAMPTZ, next_change_at TIMESTAMPTZ
) AS $$
DECLARE
  v_user_id UUID;
  v_now TIMESTAMPTZ := now();
  v_featured_count INT;
  v_max_featured INT := 2;
  v_is_already_featured BOOLEAN;
  v_target_exists BOOLEAN;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT COUNT(*) INTO v_featured_count FROM public.imoveis i
  WHERE i.corretor_id = v_user_id AND i.is_featured = true;

  IF p_imovel_id IS NULL THEN
    UPDATE public.imoveis SET is_featured = false, featured_since = NULL
    WHERE id = (SELECT i.id FROM public.imoveis i WHERE i.corretor_id = v_user_id 
      AND i.is_featured = true ORDER BY i.featured_since ASC LIMIT 1)
      AND corretor_id = v_user_id;
    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::UUID, NULL::TIMESTAMPTZ, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  SELECT i.is_featured INTO v_is_already_featured FROM public.imoveis i
  WHERE i.id = p_imovel_id AND i.corretor_id = v_user_id;

  IF v_is_already_featured THEN
    UPDATE public.imoveis SET is_featured = false, featured_since = NULL
    WHERE id = p_imovel_id AND corretor_id = v_user_id;
    RETURN QUERY SELECT true, false, 'Imóvel removido do destaque.', NULL::UUID, NULL::TIMESTAMPTZ, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  SELECT EXISTS(SELECT 1 FROM public.imoveis i WHERE i.id = p_imovel_id AND i.corretor_id = v_user_id)
  INTO v_target_exists;
  IF NOT v_target_exists THEN RAISE EXCEPTION 'Imóvel inválido.'; END IF;

  IF v_featured_count >= v_max_featured THEN
    RETURN QUERY SELECT false, false,
      'Você atingiu o limite de 2 imóveis em destaque. Remova o destaque de outro imóvel para adicionar este.',
      NULL::UUID, NULL::TIMESTAMPTZ, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  UPDATE public.imoveis SET is_featured = true, featured_since = v_now
  WHERE id = p_imovel_id AND corretor_id = v_user_id;

  RETURN QUERY SELECT true, false, 'Imóvel marcado como destaque ⭐', p_imovel_id, v_now, NULL::TIMESTAMPTZ;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Rate limit para review links (máx 5 por dia)
CREATE OR REPLACE FUNCTION public.check_review_link_rate_limit(p_corretor_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM public.review_links
  WHERE corretor_id = p_corretor_id AND created_at > now() - INTERVAL '24 hours';
  RETURN v_count < 5;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Auto-delete review links expirados
CREATE OR REPLACE FUNCTION public.auto_delete_expired_review_links()
RETURNS VOID AS $$
BEGIN
  UPDATE review_links SET auto_deleted_at = NOW()
  WHERE expires_at < (NOW() - INTERVAL '7 days') AND auto_deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
```

---

## 2. RLS POLICIES

### 2.1 profiles

```sql
-- Usuário pode ver próprio perfil
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Usuário pode inserir próprio perfil
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Usuário pode atualizar próprio perfil
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Acesso público a perfis com links ativos (para páginas públicas)
CREATE POLICY "Anonymous can view public profiles with active links"
  ON public.profiles FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM links
    WHERE links.corretor_id = profiles.id
      AND links.is_primary = true
      AND (links.expires_at IS NULL OR links.expires_at > now())
  ));
```

### 2.2 links

```sql
CREATE POLICY "Users can view their own links"
  ON public.links FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Users can insert their own links"
  ON public.links FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can update their own links"
  ON public.links FOR UPDATE USING (auth.uid() = corretor_id);

CREATE POLICY "Users can delete their own links"
  ON public.links FOR DELETE USING (auth.uid() = corretor_id);
```

### 2.3 imoveis

```sql
CREATE POLICY "Corretores can view their own properties"
  ON public.imoveis FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own properties"
  ON public.imoveis FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own properties"
  ON public.imoveis FOR UPDATE USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own properties"
  ON public.imoveis FOR DELETE USING (auth.uid() = corretor_id);

-- Imóveis ativos são visíveis publicamente
CREATE POLICY "Imóveis ativos são visíveis publicamente"
  ON public.imoveis FOR SELECT USING (ativo = true);
```

### 2.4 leads

```sql
CREATE POLICY "Corretores can view their own leads"
  ON public.leads FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own leads"
  ON public.leads FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own leads"
  ON public.leads FOR UPDATE USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own leads"
  ON public.leads FOR DELETE USING (auth.uid() = corretor_id);
```

### 2.5 analytics

```sql
CREATE POLICY "Users can view their own analytics"
  ON public.analytics FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM links WHERE links.id = analytics.link_id AND links.corretor_id = auth.uid()
  ));
```

### 2.6 reviews

```sql
-- Corretores podem ver seus próprios reviews (com PII)
CREATE POLICY "Corretores podem ver seus próprios reviews"
  ON public.reviews FOR SELECT USING (auth.uid() = corretor_id);

-- Corretores podem atualizar seus próprios reviews
CREATE POLICY "Corretores podem atualizar seus próprios reviews"
  ON public.reviews FOR UPDATE USING (auth.uid() = corretor_id);

-- Qualquer pessoa pode criar review com link válido
CREATE POLICY "Qualquer pessoa pode criar review com link válido"
  ON public.reviews FOR INSERT WITH CHECK (true);

-- NOTA: Acesso público usa a VIEW public_reviews que oculta PII
```

### 2.7 review_links

```sql
CREATE POLICY "Corretores podem criar seus próprios links"
  ON public.review_links FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem ver seus próprios links"
  ON public.review_links FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Public can validate active review tokens"
  ON public.review_links FOR SELECT
  USING (used = false AND expires_at > now());

CREATE POLICY "Public can mark review token used once"
  ON public.review_links FOR UPDATE
  USING (used = false AND expires_at > now())
  WITH CHECK (used = true);
```

### 2.8 featured_property_metrics

```sql
CREATE POLICY "Corretores podem ver suas próprias métricas de patrocinado"
  ON public.featured_property_metrics FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem inserir suas próprias métricas"
  ON public.featured_property_metrics FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem atualizar suas próprias métricas"
  ON public.featured_property_metrics FOR UPDATE USING (auth.uid() = corretor_id);
```

### 2.9 push_tokens

```sql
CREATE POLICY "Users can view their own push tokens"
  ON public.push_tokens FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Users can insert their own push tokens"
  ON public.push_tokens FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can update their own push tokens"
  ON public.push_tokens FOR UPDATE USING (auth.uid() = corretor_id);

CREATE POLICY "Users can delete their own push tokens"
  ON public.push_tokens FOR DELETE USING (auth.uid() = corretor_id);
```

### 2.10 campaigns

```sql
CREATE POLICY "Users can view their own campaigns"
  ON public.campaigns FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Users can create their own campaigns"
  ON public.campaigns FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can update their own campaigns"
  ON public.campaigns FOR UPDATE USING (auth.uid() = corretor_id);

CREATE POLICY "Users can delete their own campaigns"
  ON public.campaigns FOR DELETE USING (auth.uid() = corretor_id);
```

### 2.11 feedbacks

```sql
CREATE POLICY "Users can create their own feedbacks"
  ON public.feedbacks FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Users can view their own feedbacks"
  ON public.feedbacks FOR SELECT USING (auth.uid() = corretor_id);
```

### 2.12 client_photos

```sql
CREATE POLICY "Corretores can view their own photos"
  ON public.client_photos FOR SELECT USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own photos"
  ON public.client_photos FOR INSERT WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own photos"
  ON public.client_photos FOR UPDATE USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own photos"
  ON public.client_photos FOR DELETE USING (auth.uid() = corretor_id);

-- Fotos ativas são visíveis publicamente
CREATE POLICY "Active photos are publicly visible"
  ON public.client_photos FOR SELECT USING (is_active = true);
```

### 2.13 imobizap_care_contributions

```sql
CREATE POLICY "Users can view their own contributions"
  ON public.imobizap_care_contributions FOR SELECT USING (auth.uid() = corretor_id);
```

---

## 3. EDGE FUNCTIONS

### Configuração (`supabase/config.toml`)

```toml
project_id = "SEU_PROJECT_ID"

[functions.webhook-whatsapp]
verify_jwt = false

[functions.create_public_lead]
verify_jwt = false

[functions.send_push_notification]
verify_jwt = false

[functions.share-property]
verify_jwt = false

[functions.share-profile]
verify_jwt = false

[functions.gerar-descricao-imovel]
verify_jwt = false

[functions.gerar-mensagem-lead]
verify_jwt = false

[functions.create-link-v2]
verify_jwt = false

[functions.refine-bio]
verify_jwt = false
```

### 3.1 create_public_lead

**Propósito:** Captura leads públicos, envia email e push notification.

**Endpoint:** `POST /functions/v1/create_public_lead`

**Headers:**
- `Content-Type: application/json`

**Body:**
```json
{
  "corretor_id": "uuid",
  "nome": "string",
  "telefone": "string",
  "cidade": "string (opcional)",
  "bairro": "string (opcional)",
  "tipo_imovel": "string (opcional)",
  "budget": "number (opcional)",
  "observacoes": "string (opcional)",
  "imovel_id": "uuid (opcional)",
  "intent": "CONTACT | WHATSAPP",
  "source": "string (ex: PROFILE_WHATSAPP, FEATURED_INTEREST)",
  "corretor_slug": "string",
  "property_slug": "string (opcional)",
  "property_title": "string (opcional)",
  "origin": "string"
}
```

**Funcionalidades:**
- Valida limite de 250 leads por corretor (Plano Autônomo)
- Insere lead no banco
- Envia email via Resend para o corretor
- Envia push notification
- Registra métricas para imóveis patrocinados

**Secrets necessários:** `RESEND_API_KEY`

### 3.2 create-link-v2

**Propósito:** Cria link primário e atualiza perfil (usado no onboarding).

**Endpoint:** `POST /functions/v1/create-link-v2`

**Headers:**
- `Authorization: Bearer <jwt>`
- `Content-Type: application/json`

**Body:**
```json
{
  "full_name": "string",
  "slug": "string",
  "whatsapp_number": "string (+5511999999999)",
  "profissao": "string",
  "email_profissional": "string (opcional)",
  "message": "string (opcional)",
  "photo_url": "string (opcional)",
  "gender": "M | F (opcional)"
}
```

**Validações:**
- Slug único (verifica duplicidade)
- WhatsApp único (verifica duplicidade)
- Formato de WhatsApp internacional

### 3.3 gerar-descricao-imovel

**Propósito:** Gera descrição profissional do imóvel via IA.

**Endpoint:** `POST /functions/v1/gerar-descricao-imovel`

**Body:**
```json
{
  "titulo": "string",
  "tipo": "string",
  "quartos": "number",
  "banheiros": "number",
  "metragem": "number",
  "cidade": "string",
  "bairro": "string",
  "preco": "number",
  "caracteristicas": ["string"],
  "andar": "string",
  "vagas": "number",
  "mobilia": "string",
  "status_construcao": "string",
  "vista": "string",
  "condicao_geral": "string"
}
```

**Retorno:**
```json
{ "descricao": "Texto gerado com máx 80 palavras" }
```

**API utilizada:** Lovable AI Gateway (`google/gemini-2.5-flash`)

### 3.4 gerar-mensagem-lead

**Propósito:** Gera mensagem de WhatsApp personalizada para lead.

**Endpoint:** `POST /functions/v1/gerar-mensagem-lead`

**Body:**
```json
{
  "lead": {
    "nome": "string",
    "cidade": "string",
    "bairro": "string",
    "tipo_imovel": "string"
  },
  "imovel": {
    "titulo": "string",
    "tipo": "string",
    "cidade": "string",
    "bairro": "string",
    "preco": "number",
    "quartos": "number",
    "metragem": "number",
    "status_construcao": "string",
    "vista": "string"
  },
  "corretor": {
    "full_name": "string"
  },
  "tone": "formal | casual | objective"
}
```

**Retorno:**
```json
{ "mensagem": "Mensagem gerada para WhatsApp" }
```

### 3.5 refine-bio

**Propósito:** Reescreve bio do corretor em duas versões.

**Endpoint:** `POST /functions/v1/refine-bio`

**Body:**
```json
{
  "bioText": "string",
  "cidade": "string (opcional)"
}
```

**Retorno:**
```json
{
  "profissional": "Versão formal (máx 60 palavras)",
  "humana": "Versão empática (máx 60 palavras)"
}
```

### 3.6 share-profile

**Propósito:** Gera HTML com Open Graph para compartilhamento de perfil.

**Endpoint:** `GET /functions/v1/share-profile/{slug}`

**Comportamento:**
- **Crawlers sociais** (WhatsApp, Facebook, Twitter, etc.): Retorna HTML com OG tags
- **Humanos**: Redireciona 302 para `https://imobizap.app/{slug}`

**OG Tags geradas:**
- `og:title`: Nome + Cidade
- `og:description`: Rating médio se ≥5 reviews
- `og:image`: Foto do corretor ou fallback

### 3.7 share-property

**Propósito:** Gera HTML com Open Graph para compartilhamento de imóvel.

**Endpoint:** `GET /functions/v1/share-property/{imovelSlug}`

**Comportamento:**
- **Crawlers sociais**: Retorna HTML com OG tags (título, preço, foto de capa)
- **Humanos**: Redireciona 302 para `https://imobizap.app/{corretorSlug}/{imovelSlug}`

### 3.8 send_push_notification

**Propósito:** Envia push notification via Web Push API.

**Endpoint:** `POST /functions/v1/send_push_notification`

**Body:**
```json
{
  "corretor_id": "uuid",
  "title": "string",
  "body": "string",
  "url": "string (opcional)"
}
```

**Funcionalidades:**
- Busca tokens do usuário na tabela `push_tokens`
- Envia para cada token registrado
- Remove tokens inválidos (status 410)

### 3.9 webhook-whatsapp

**Propósito:** Recebe webhooks externos e cria leads automaticamente.

**Endpoint:** `POST /functions/v1/webhook-whatsapp`

**Headers de autenticação (recomendado):**
- `x-webhook-signature`: HMAC-SHA256 da payload
- `x-webhook-timestamp`: Timestamp em milissegundos

**Body:**
```json
{
  "nome": "string",
  "telefone": "string",
  "mensagem": "string",
  "utm_source": "string (opcional)"
}
```

**Segurança:**
- Validação HMAC se `WEBHOOK_WHATSAPP_SECRET` configurado
- Rate limiting: 10 requests/hora por telefone
- Validação de telefone brasileiro
- Filtro de mensagens profissionais (keywords)

**Secret necessário:** `WEBHOOK_WHATSAPP_SECRET` (opcional mas recomendado)

---

## 4. WEBHOOKS

### 4.1 WhatsApp Webhook (webhook-whatsapp)

**URL:** `https://{project_id}.supabase.co/functions/v1/webhook-whatsapp`

**Método:** POST

**Headers necessários:**
```
Content-Type: application/json
x-webhook-signature: <hmac-sha256-hex>
x-webhook-timestamp: <unix-timestamp-ms>
```

**Cálculo da assinatura:**
```javascript
const message = `${timestamp}.${JSON.stringify(payload)}`;
const signature = crypto
  .createHmac('sha256', WEBHOOK_WHATSAPP_SECRET)
  .update(message)
  .digest('hex');
```

**Eventos que disparam:** Mensagens recebidas no WhatsApp Business API

**Payload esperado:**
```json
{
  "nome": "Nome do cliente",
  "telefone": "11999999999",
  "mensagem": "Olá, tenho interesse no apartamento...",
  "utm_source": "instagram" 
}
```

**Processamento:**
1. Valida assinatura HMAC (se configurado)
2. Valida timestamp (máx 5 min)
3. Aplica rate limiting
4. Busca corretor pelo WhatsApp
5. Valida se mensagem é profissional
6. Cria lead automaticamente

---

## 5. STORAGE BUCKETS

### 5.1 Buckets configurados

| Bucket | Público | Propósito |
|--------|---------|-----------|
| `avatars` | Sim | Fotos de perfil dos corretores |
| `imoveis` | Sim | Fotos dos imóveis |
| `vcards` | Sim | Arquivos vCard para download |
| `review-photos` | Sim | Fotos enviadas em reviews |

### 5.2 Estrutura de pastas

```
avatars/
  └── {user_id}/
      └── avatar.{ext}

imoveis/
  └── {user_id}/
      └── {imovel_id}/
          └── {timestamp}-{random}.{ext}

vcards/
  └── {user_id}/
      └── contact.vcf

review-photos/
  └── {review_id}/
      └── photo.{ext}
```

### 5.3 Políticas de Storage

```sql
-- avatars bucket
CREATE POLICY "Avatar images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- imoveis bucket
CREATE POLICY "Property images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'imoveis');

CREATE POLICY "Users can upload property images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'imoveis' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update property images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'imoveis' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete property images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'imoveis' AND auth.uid()::text = (storage.foldername(name))[1]);

-- vcards bucket
CREATE POLICY "vCards are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'vcards');

CREATE POLICY "Users can manage their own vCards"
  ON storage.objects FOR ALL
  USING (bucket_id = 'vcards' AND auth.uid()::text = (storage.foldername(name))[1]);

-- review-photos bucket
CREATE POLICY "Review photos are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'review-photos');

CREATE POLICY "Anyone can upload review photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'review-photos');
```

---

## 6. AUTHENTICATION

### 6.1 Provedores configurados

| Provedor | Status | Configuração |
|----------|--------|--------------|
| Email/Password | ✅ Ativo | Auto-confirm habilitado |
| Google OAuth | ⚙️ Opcional | Requer configuração |

### 6.2 Configurações de Auth

```
Site URL: https://imobizap.app
Redirect URLs:
  - https://imobizap.app/auth/callback
  - https://*.lovable.app/auth/callback
  - http://localhost:5173/auth/callback

Auto-confirm email: true
Disable signup: false
Anonymous users: false
```

### 6.3 Callback de autenticação

**Rota:** `/auth/callback`

**Arquivo:** `src/pages/AuthCallback.tsx`

```typescript
// Processa o código de autenticação e redireciona
useEffect(() => {
  const handleCallback = async () => {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      navigate('/app');
    }
  };
  handleCallback();
}, []);
```

### 6.4 Google OAuth (se configurar)

**Google Cloud Console:**
1. Criar OAuth Client ID (Web application)
2. Authorized JavaScript origins: `https://imobizap.app`
3. Authorized redirect URIs: `https://{project_id}.supabase.co/auth/v1/callback`

**Supabase Dashboard:**
1. Authentication > Providers > Google
2. Inserir Client ID e Client Secret

---

## 7. VARIÁVEIS DE AMBIENTE

### 7.1 Variáveis Públicas (VITE_)

```env
# Expostas no cliente (frontend)
VITE_SUPABASE_URL=https://{project_id}.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY={anon_key}
VITE_SUPABASE_PROJECT_ID={project_id}
```

### 7.2 Variáveis Privadas (Edge Functions)

```env
# Configuradas automaticamente pelo Supabase
SUPABASE_URL=https://{project_id}.supabase.co
SUPABASE_ANON_KEY={anon_key}
SUPABASE_SERVICE_ROLE_KEY={service_role_key}
SUPABASE_DB_URL=postgresql://...

# Configuradas manualmente (Secrets)
RESEND_API_KEY={resend_api_key}
LOVABLE_API_KEY={lovable_ai_key}
WEBHOOK_WHATSAPP_SECRET={hmac_secret}
```

### 7.3 Como configurar secrets no Supabase

1. Acesse: **Dashboard > Project Settings > Edge Functions**
2. Clique em **Manage Secrets**
3. Adicione cada secret com nome e valor

---

## 8. INTEGRAÇÕES EXTERNAS

### 8.1 Resend (Email)

**Propósito:** Envio de emails de notificação de leads

**Domínio verificado:** `send.imobizap.app`

**From:** `leads@send.imobizap.app`  
**Reply-To:** `leads@imobizap.app`

**Configuração:**
1. Criar conta em https://resend.com
2. Verificar domínio DNS (DKIM, SPF, DMARC)
3. Gerar API key
4. Adicionar `RESEND_API_KEY` aos secrets

### 8.2 Lovable AI Gateway

**Propósito:** Geração de textos via IA (bio, descrições, mensagens)

**Endpoint:** `https://ai.gateway.lovable.dev/v1/chat/completions`

**Modelos utilizados:**
- `google/gemini-2.5-flash` (padrão)

**Headers:**
```
Authorization: Bearer {LOVABLE_API_KEY}
Content-Type: application/json
```

### 8.3 Web Push API

**Propósito:** Push notifications nativas no navegador

**Implementação:**
- Service Worker em `public/sw.js`
- PushManager API no frontend
- Edge Function para disparar

---

## 9. FLUXOS PRINCIPAIS

### 9.1 Cadastro de Corretor

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Frontend
    participant A as Auth
    participant DB as Database
    participant EF as Edge Function

    U->>F: Acessa /login
    U->>F: Clica "Criar conta"
    F->>A: signUp(email, password)
    A->>DB: Cria auth.users
    DB->>DB: Trigger handle_new_user()
    DB->>DB: Cria profiles (vazio)
    A-->>F: Session token
    F->>F: Redireciona /app
    F->>F: Detecta !hasLink
    F->>F: Abre OnboardingWizard
    U->>F: Preenche nome, WhatsApp, slug
    F->>EF: POST /create-link-v2
    EF->>DB: Valida slug único
    EF->>DB: Valida WhatsApp único
    EF->>DB: UPDATE profiles
    EF->>DB: INSERT links
    EF-->>F: {success: true, slug}
    F->>F: Redireciona /app (dashboard)
```

### 9.2 Publicação de Imóvel

```mermaid
sequenceDiagram
    participant C as Corretor
    participant D as Dashboard
    participant DB as Database
    participant S as Storage
    participant AI as Edge Function IA

    C->>D: Clica "Adicionar imóvel"
    D->>D: Abre formulário
    C->>D: Preenche dados básicos
    C->>D: Upload fotos
    D->>S: Upload para bucket 'imoveis'
    S-->>D: URLs públicas
    C->>D: Clica "✨ Gerar com IA"
    D->>AI: POST /gerar-descricao-imovel
    AI-->>D: {descricao: "..."}
    C->>D: Salvar imóvel
    D->>DB: INSERT imoveis
    DB->>DB: Trigger set_imovel_slug()
    DB-->>D: {id, slug}
    D->>D: Atualiza lista de imóveis
```

### 9.3 Captação de Lead (Fluxo Lead Intercept)

```mermaid
sequenceDiagram
    participant V as Visitante
    participant P as Página Pública
    participant M as PublicLeadModal
    participant EF as create_public_lead
    participant DB as Database
    participant E as Resend
    participant PN as Push Notification

    V->>P: Acessa /{slug} ou /{slug}/{imovel}
    P->>DB: RPC get_public_link_and_profile
    DB-->>P: Dados do corretor
    V->>P: Clica "Tenho interesse" ou WhatsApp
    P->>M: Abre modal com intent + source
    V->>M: Preenche nome e telefone
    V->>M: Clica "Enviar"
    M->>EF: POST /create_public_lead
    EF->>DB: Verifica limite (250 leads)
    EF->>DB: INSERT leads
    EF->>DB: RPC increment_featured_property_metrics
    EF->>E: Envia email via Resend
    EF->>PN: POST /send_push_notification
    PN->>DB: Busca push_tokens
    PN->>PN: Dispara Web Push
    EF-->>M: {success: true, lead_id}
    
    alt Intent = WHATSAPP
        M->>M: Redireciona para wa.me/...
    else Intent = CONTACT
        M->>M: Mostra mensagem de sucesso
    end
```

### 9.4 Sistema de Reviews com Tokens

```mermaid
sequenceDiagram
    participant C as Corretor
    participant D as Dashboard
    participant DB as Database
    participant CL as Cliente
    participant RF as ReviewForm

    C->>D: Clica "Gerar link de avaliação"
    D->>DB: RPC check_review_link_rate_limit
    DB-->>D: true (pode criar)
    D->>DB: INSERT review_links (token, expires_at)
    DB-->>D: {id, token}
    D->>D: Mostra link para copiar
    C->>C: Envia link ao cliente
    CL->>RF: Acessa /review/{token}
    RF->>DB: SELECT review_links WHERE token = ?
    DB-->>RF: {corretor_id, expires_at, used}
    
    alt Token válido
        RF->>RF: Mostra formulário
        CL->>RF: Preenche rating, comment, nome
        RF->>DB: INSERT reviews
        RF->>DB: UPDATE review_links SET used = true
        RF->>RF: Mostra confirmação
    else Token inválido/expirado
        RF->>RF: Mostra erro
    end
```

### 9.5 Geração de Preview OG (Compartilhamento)

```mermaid
sequenceDiagram
    participant U as Usuário
    participant W as WhatsApp/Facebook
    participant EF as share-profile/property
    participant DB as Database
    participant S as SPA

    U->>W: Cola link de compartilhamento
    W->>EF: GET /share-profile/{slug}
    EF->>EF: Detecta User-Agent (crawler)
    EF->>DB: Busca profile + reviews
    EF->>EF: Gera OG tags
    EF-->>W: HTML com meta tags
    W->>W: Renderiza preview
    
    Note over U,W: Usuário clica no link
    
    U->>EF: GET /share-profile/{slug}
    EF->>EF: Detecta User-Agent (humano)
    EF-->>U: 302 Redirect
    U->>S: Acessa imobizap.app/{slug}
    S->>S: Renderiza SPA
```

---

## Checklist de Migração

### Pré-requisitos
- [ ] Criar novo projeto Supabase
- [ ] Configurar domínio customizado (opcional)

### Database
- [ ] Executar todos os CREATE TYPE
- [ ] Executar todos os CREATE TABLE
- [ ] Executar todos os CREATE INDEX
- [ ] Executar todos os CREATE FUNCTION
- [ ] Executar todos os CREATE TRIGGER
- [ ] Executar todos os CREATE POLICY
- [ ] Criar VIEW public_reviews
- [ ] Criar trigger on_auth_user_created (no SQL Editor)

### Storage
- [ ] Criar bucket 'avatars' (público)
- [ ] Criar bucket 'imoveis' (público)
- [ ] Criar bucket 'vcards' (público)
- [ ] Criar bucket 'review-photos' (público)
- [ ] Aplicar políticas de storage

### Edge Functions
- [ ] Deploy create_public_lead
- [ ] Deploy create-link-v2
- [ ] Deploy gerar-descricao-imovel
- [ ] Deploy gerar-mensagem-lead
- [ ] Deploy refine-bio
- [ ] Deploy share-profile
- [ ] Deploy share-property
- [ ] Deploy send_push_notification
- [ ] Deploy webhook-whatsapp

### Secrets
- [ ] Configurar RESEND_API_KEY
- [ ] Configurar LOVABLE_API_KEY (ou equivalente)
- [ ] Configurar WEBHOOK_WHATSAPP_SECRET

### Auth
- [ ] Habilitar Email/Password
- [ ] Configurar Site URL
- [ ] Configurar Redirect URLs
- [ ] Habilitar auto-confirm (dev)
- [ ] Configurar Google OAuth (opcional)

### Frontend
- [ ] Atualizar VITE_SUPABASE_URL
- [ ] Atualizar VITE_SUPABASE_PUBLISHABLE_KEY
- [ ] Atualizar VITE_SUPABASE_PROJECT_ID
- [ ] Atualizar URLs de edge functions no código

### DNS (se domínio próprio)
- [ ] Configurar CNAME para Supabase
- [ ] Verificar domínio no Resend
- [ ] Configurar DKIM, SPF, DMARC

---

**Gerado automaticamente em:** 2026-01-26  
**Projeto:** ImobiZap  
**Versão do schema:** 2.0
