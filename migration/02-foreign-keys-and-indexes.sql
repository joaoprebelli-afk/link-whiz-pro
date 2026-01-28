-- ============================================================
-- FILE 2: FOREIGN KEYS AND INDEXES
-- Run this SECOND after enums-and-tables.sql
-- ============================================================

-- ============================================================
-- FOREIGN KEYS
-- ============================================================

-- user_roles -> auth.users
ALTER TABLE public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES auth.users(id)
    ON DELETE CASCADE;

-- links -> profiles (corretor_id)
-- Note: We don't add FK to profiles.id since links need to be queried publicly
-- and profiles.id references auth.users which we can't query directly

-- analytics -> links
ALTER TABLE public.analytics
    ADD CONSTRAINT analytics_link_id_fkey
    FOREIGN KEY (link_id)
    REFERENCES public.links(id)
    ON DELETE CASCADE;

-- analytics -> profiles
ALTER TABLE public.analytics
    ADD CONSTRAINT analytics_profile_id_fkey
    FOREIGN KEY (profile_id)
    REFERENCES public.profiles(id)
    ON DELETE SET NULL;

-- campaigns -> profiles
ALTER TABLE public.campaigns
    ADD CONSTRAINT campaigns_corretor_id_fkey
    FOREIGN KEY (corretor_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- imoveis -> profiles
ALTER TABLE public.imoveis
    ADD CONSTRAINT imoveis_corretor_id_fkey
    FOREIGN KEY (corretor_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- leads -> profiles
ALTER TABLE public.leads
    ADD CONSTRAINT leads_corretor_id_fkey
    FOREIGN KEY (corretor_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- leads -> imoveis
ALTER TABLE public.leads
    ADD CONSTRAINT leads_imovel_id_fkey
    FOREIGN KEY (imovel_id)
    REFERENCES public.imoveis(id)
    ON DELETE SET NULL;

-- reviews -> review_links
ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_review_link_id_fkey
    FOREIGN KEY (review_link_id)
    REFERENCES public.review_links(id)
    ON DELETE SET NULL;

-- featured_property_metrics -> profiles
ALTER TABLE public.featured_property_metrics
    ADD CONSTRAINT featured_property_metrics_corretor_id_fkey
    FOREIGN KEY (corretor_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- featured_property_metrics -> imoveis
ALTER TABLE public.featured_property_metrics
    ADD CONSTRAINT featured_property_metrics_imovel_id_fkey
    FOREIGN KEY (imovel_id)
    REFERENCES public.imoveis(id)
    ON DELETE CASCADE;

-- push_tokens -> profiles
ALTER TABLE public.push_tokens
    ADD CONSTRAINT push_tokens_corretor_id_fkey
    FOREIGN KEY (corretor_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- imobizap_care_contributions -> profiles
ALTER TABLE public.imobizap_care_contributions
    ADD CONSTRAINT imobizap_care_contributions_corretor_id_fkey
    FOREIGN KEY (corretor_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- ============================================================
-- INDEXES
-- ============================================================

-- profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_plan ON public.profiles(plan);

-- user_roles indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- links indexes
CREATE INDEX IF NOT EXISTS idx_links_corretor_id ON public.links(corretor_id);
CREATE INDEX IF NOT EXISTS idx_links_slug ON public.links(slug);
CREATE INDEX IF NOT EXISTS idx_links_whatsapp_number ON public.links(whatsapp_number);
CREATE INDEX IF NOT EXISTS idx_links_type ON public.links(type);
CREATE INDEX IF NOT EXISTS idx_links_is_primary ON public.links(is_primary);

-- analytics indexes
CREATE INDEX IF NOT EXISTS idx_analytics_link_id ON public.analytics(link_id);
CREATE INDEX IF NOT EXISTS idx_analytics_profile_id ON public.analytics(profile_id);

-- campaigns indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_corretor_id ON public.campaigns(corretor_id);

-- feedbacks indexes
CREATE INDEX IF NOT EXISTS idx_feedbacks_corretor_id ON public.feedbacks(corretor_id);

-- imoveis indexes
CREATE INDEX IF NOT EXISTS idx_imoveis_corretor_id ON public.imoveis(corretor_id);
CREATE INDEX IF NOT EXISTS idx_imoveis_slug ON public.imoveis(slug);
CREATE INDEX IF NOT EXISTS idx_imoveis_ativo ON public.imoveis(ativo);
CREATE INDEX IF NOT EXISTS idx_imoveis_is_featured ON public.imoveis(is_featured);
CREATE INDEX IF NOT EXISTS idx_imoveis_status ON public.imoveis(status);
CREATE INDEX IF NOT EXISTS idx_imoveis_cidade ON public.imoveis(cidade);
CREATE INDEX IF NOT EXISTS idx_imoveis_bairro ON public.imoveis(bairro);
CREATE INDEX IF NOT EXISTS idx_imoveis_tipo ON public.imoveis(tipo);

-- leads indexes
CREATE INDEX IF NOT EXISTS idx_leads_corretor_id ON public.leads(corretor_id);
CREATE INDEX IF NOT EXISTS idx_leads_imovel_id ON public.leads(imovel_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_telefone ON public.leads(telefone);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);

-- review_links indexes
CREATE INDEX IF NOT EXISTS idx_review_links_corretor_id ON public.review_links(corretor_id);
CREATE INDEX IF NOT EXISTS idx_review_links_token ON public.review_links(token);
CREATE INDEX IF NOT EXISTS idx_review_links_expires_at ON public.review_links(expires_at);

-- reviews indexes
CREATE INDEX IF NOT EXISTS idx_reviews_corretor_id ON public.reviews(corretor_id);
CREATE INDEX IF NOT EXISTS idx_reviews_review_link_id ON public.reviews(review_link_id);
CREATE INDEX IF NOT EXISTS idx_reviews_approved ON public.reviews(approved);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON public.reviews(rating);

-- client_photos indexes
CREATE INDEX IF NOT EXISTS idx_client_photos_corretor_id ON public.client_photos(corretor_id);
CREATE INDEX IF NOT EXISTS idx_client_photos_is_active ON public.client_photos(is_active);
CREATE INDEX IF NOT EXISTS idx_client_photos_display_order ON public.client_photos(display_order);

-- push_tokens indexes
CREATE INDEX IF NOT EXISTS idx_push_tokens_corretor_id ON public.push_tokens(corretor_id);

-- featured_property_metrics indexes
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_corretor_id ON public.featured_property_metrics(corretor_id);
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_imovel_id ON public.featured_property_metrics(imovel_id);
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_campaign_dates ON public.featured_property_metrics(campaign_start_date, campaign_end_date);

-- imobizap_care_contributions indexes
CREATE INDEX IF NOT EXISTS idx_imobizap_care_contributions_corretor_id ON public.imobizap_care_contributions(corretor_id);

-- ============================================================
-- End of File 2
-- ============================================================
