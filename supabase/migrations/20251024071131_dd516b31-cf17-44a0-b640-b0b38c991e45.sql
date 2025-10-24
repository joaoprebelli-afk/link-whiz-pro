-- ========================================
-- ATUALIZAÇÃO DAS TABELAS IMOBIZAP
-- Adiciona suporte para perfil público, CRM e planos
-- ========================================

-- 1️⃣ PROFILES
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS profile_photo text,
ADD COLUMN IF NOT EXISTS banner_photo text,
ADD COLUMN IF NOT EXISTS headline text,
ADD COLUMN IF NOT EXISTS verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS response_time text,
ADD COLUMN IF NOT EXISTS video_url text,
ADD COLUMN IF NOT EXISTS badges jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS show_reviews boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS whatsapp_number text,
ADD COLUMN IF NOT EXISTS contact_button_text text DEFAULT 'Falar com corretor',
ADD COLUMN IF NOT EXISTS redirect_url text;

-- Criar índice para buscas por cidade
CREATE INDEX IF NOT EXISTS idx_profiles_cidade ON public.profiles(cidade);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(verified);

-- 2️⃣ LINKS
ALTER TABLE public.links
ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS share_count integer DEFAULT 0;

-- Renomear phone_number para whatsapp_number (se ainda não foi renomeado)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'links' 
    AND column_name = 'phone_number'
  ) THEN
    ALTER TABLE public.links RENAME COLUMN phone_number TO whatsapp_number;
  END IF;
END $$;

-- Criar índice para alias
CREATE INDEX IF NOT EXISTS idx_links_alias ON public.links(alias);
CREATE INDEX IF NOT EXISTS idx_links_user_type ON public.links(user_id, type);

-- 3️⃣ LEADS
-- Criar enum para prioridade
DO $$ BEGIN
  CREATE TYPE lead_priority AS ENUM ('baixa', 'media', 'alta');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE public.leads
ADD COLUMN IF NOT EXISTS interest text,
ADD COLUMN IF NOT EXISTS last_contact_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS next_follow_up timestamp with time zone,
ADD COLUMN IF NOT EXISTS priority lead_priority DEFAULT 'media',
ADD COLUMN IF NOT EXISTS auto_action text,
ADD COLUMN IF NOT EXISTS origin_logo text,
ADD COLUMN IF NOT EXISTS prospect_date timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS follow_up_notes text;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_leads_corretor_status ON public.leads(corretor_id, status);
CREATE INDEX IF NOT EXISTS idx_leads_next_follow_up ON public.leads(next_follow_up) WHERE next_follow_up IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_leads_priority ON public.leads(priority);

-- 4️⃣ IMOVEIS
-- Criar enum para status
DO $$ BEGIN
  CREATE TYPE imovel_status AS ENUM ('disponivel', 'vendido', 'em_negociacao');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE public.imoveis
ADD COLUMN IF NOT EXISTS condominio numeric,
ADD COLUMN IF NOT EXISTS iptu numeric,
ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS status imovel_status DEFAULT 'disponivel',
ADD COLUMN IF NOT EXISTS tags jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS latitude numeric,
ADD COLUMN IF NOT EXISTS longitude numeric,
ADD COLUMN IF NOT EXISTS views_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS featured_until timestamp with time zone;

-- Criar índices para buscas
CREATE INDEX IF NOT EXISTS idx_imoveis_corretor_status ON public.imoveis(corretor_id, status);
CREATE INDEX IF NOT EXISTS idx_imoveis_cidade_tipo ON public.imoveis(cidade, tipo);
CREATE INDEX IF NOT EXISTS idx_imoveis_preco ON public.imoveis(preco);
CREATE INDEX IF NOT EXISTS idx_imoveis_is_featured ON public.imoveis(is_featured) WHERE is_featured = true;

-- 5️⃣ FEEDBACKS
ALTER TABLE public.feedbacks
ADD COLUMN IF NOT EXISTS reviewer_name text,
ADD COLUMN IF NOT EXISTS reviewer_photo text,
ADD COLUMN IF NOT EXISTS rating integer CHECK (rating >= 1 AND rating <= 5),
ADD COLUMN IF NOT EXISTS comment text,
ADD COLUMN IF NOT EXISTS approved boolean DEFAULT false;

-- Renomear colunas antigas (manter compatibilidade)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'feedbacks' 
    AND column_name = 'feedback_gostou'
  ) THEN
    ALTER TABLE public.feedbacks RENAME COLUMN feedback_gostou TO prosseguir;
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'feedbacks' 
    AND column_name = 'feedback_melhorar'
  ) THEN
    ALTER TABLE public.feedbacks RENAME COLUMN feedback_melhorar TO melhorar;
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'feedbacks' 
    AND column_name = 'feedback_faltando'
  ) THEN
    ALTER TABLE public.feedbacks RENAME COLUMN feedback_faltando TO faltando;
  END IF;
END $$;

-- Criar índice para reviews aprovados
CREATE INDEX IF NOT EXISTS idx_feedbacks_user_approved ON public.feedbacks(user_id, approved);

-- 6️⃣ CAMPAIGNS
ALTER TABLE public.campaigns
ADD COLUMN IF NOT EXISTS platform text,
ADD COLUMN IF NOT EXISTS budget numeric,
ADD COLUMN IF NOT EXISTS auto_generated boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS performance_metrics jsonb DEFAULT '{}'::jsonb;

-- Criar índice
CREATE INDEX IF NOT EXISTS idx_campaigns_user_platform ON public.campaigns(user_id, platform);

-- 7️⃣ ANALYTICS
ALTER TABLE public.analytics
ADD COLUMN IF NOT EXISTS profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS total_whatsapp_clicks integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_imovel_clicks integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_leads integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS period_start timestamp with time zone,
ADD COLUMN IF NOT EXISTS period_end timestamp with time zone;

-- Renomear page_views para total_page_views
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'analytics' 
    AND column_name = 'page_views'
  ) THEN
    ALTER TABLE public.analytics RENAME COLUMN page_views TO total_page_views;
  END IF;
END $$;

-- Criar índices para analytics
CREATE INDEX IF NOT EXISTS idx_analytics_profile_id ON public.analytics(profile_id);
CREATE INDEX IF NOT EXISTS idx_analytics_period ON public.analytics(period_start, period_end);

-- ========================================
-- COMENTÁRIOS PARA DOCUMENTAÇÃO
-- ========================================

COMMENT ON COLUMN public.profiles.profile_photo IS 'Foto do perfil do corretor';
COMMENT ON COLUMN public.profiles.banner_photo IS 'Banner do perfil público';
COMMENT ON COLUMN public.profiles.headline IS 'Título/chamada principal do corretor';
COMMENT ON COLUMN public.profiles.verified IS 'Corretor verificado pela plataforma';
COMMENT ON COLUMN public.profiles.response_time IS 'Tempo médio de resposta (ex: "Responde em 2h")';
COMMENT ON COLUMN public.profiles.badges IS 'Badges/conquistas do corretor';
COMMENT ON COLUMN public.profiles.whatsapp_number IS 'Número do WhatsApp para contato';

COMMENT ON COLUMN public.leads.priority IS 'Prioridade do lead (baixa, media, alta)';
COMMENT ON COLUMN public.leads.next_follow_up IS 'Data/hora do próximo follow-up';
COMMENT ON COLUMN public.leads.follow_up_notes IS 'Notas sobre follow-ups anteriores';

COMMENT ON COLUMN public.imoveis.is_featured IS 'Imóvel em destaque (plano premium)';
COMMENT ON COLUMN public.imoveis.status IS 'Status atual do imóvel';
COMMENT ON COLUMN public.imoveis.featured_until IS 'Data até quando o imóvel ficará em destaque';

COMMENT ON COLUMN public.feedbacks.rating IS 'Avaliação de 1 a 5 estrelas';
COMMENT ON COLUMN public.feedbacks.approved IS 'Review aprovado para exibição pública';