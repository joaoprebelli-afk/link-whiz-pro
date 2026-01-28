-- ============================================================
-- FILE 4: RLS POLICIES AND STORAGE
-- Run this FOURTH after functions-and-triggers.sql
-- ============================================================

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imoveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.featured_property_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imobizap_care_contributions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PROFILES RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own profile or public profiles" ON public.profiles;
CREATE POLICY "Users can view own profile or public profiles"
  ON public.profiles FOR SELECT
  USING (
    (auth.uid() = id) OR 
    (EXISTS (
      SELECT 1 FROM links
      WHERE links.corretor_id = profiles.id 
        AND links.is_primary = true 
        AND (links.expires_at IS NULL OR links.expires_at > now())
    ))
  );

DROP POLICY IF EXISTS "Anonymous can view public profiles with active links" ON public.profiles;
CREATE POLICY "Anonymous can view public profiles with active links"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM links
      WHERE links.corretor_id = profiles.id 
        AND links.is_primary = true 
        AND (links.expires_at IS NULL OR links.expires_at > now())
    )
  );

-- ============================================================
-- USER_ROLES RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
CREATE POLICY "Admins can insert roles"
  ON public.user_roles FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update roles" ON public.user_roles;
CREATE POLICY "Admins can update roles"
  ON public.user_roles FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;
CREATE POLICY "Admins can delete roles"
  ON public.user_roles FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

-- ============================================================
-- LINKS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own links" ON public.links;
CREATE POLICY "Users can view their own links"
  ON public.links FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can insert their own links" ON public.links;
CREATE POLICY "Users can insert their own links"
  ON public.links FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can update their own links" ON public.links;
CREATE POLICY "Users can update their own links"
  ON public.links FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can delete their own links" ON public.links;
CREATE POLICY "Users can delete their own links"
  ON public.links FOR DELETE
  USING (auth.uid() = corretor_id);

-- ============================================================
-- ANALYTICS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own analytics" ON public.analytics;
CREATE POLICY "Users can view their own analytics"
  ON public.analytics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM links
      WHERE links.id = analytics.link_id 
        AND links.corretor_id = auth.uid()
    )
  );

-- ============================================================
-- CAMPAIGNS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own campaigns" ON public.campaigns;
CREATE POLICY "Users can view their own campaigns"
  ON public.campaigns FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can create their own campaigns" ON public.campaigns;
CREATE POLICY "Users can create their own campaigns"
  ON public.campaigns FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can update their own campaigns" ON public.campaigns;
CREATE POLICY "Users can update their own campaigns"
  ON public.campaigns FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can delete their own campaigns" ON public.campaigns;
CREATE POLICY "Users can delete their own campaigns"
  ON public.campaigns FOR DELETE
  USING (auth.uid() = corretor_id);

-- ============================================================
-- FEEDBACKS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own feedbacks" ON public.feedbacks;
CREATE POLICY "Users can view their own feedbacks"
  ON public.feedbacks FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can create their own feedbacks" ON public.feedbacks;
CREATE POLICY "Users can create their own feedbacks"
  ON public.feedbacks FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

-- ============================================================
-- IMOVEIS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Corretores can view their own properties" ON public.imoveis;
CREATE POLICY "Corretores can view their own properties"
  ON public.imoveis FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can create their own properties" ON public.imoveis;
CREATE POLICY "Corretores can create their own properties"
  ON public.imoveis FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can update their own properties" ON public.imoveis;
CREATE POLICY "Corretores can update their own properties"
  ON public.imoveis FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can delete their own properties" ON public.imoveis;
CREATE POLICY "Corretores can delete their own properties"
  ON public.imoveis FOR DELETE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Imóveis ativos são visíveis publicamente" ON public.imoveis;
CREATE POLICY "Imóveis ativos são visíveis publicamente"
  ON public.imoveis FOR SELECT
  USING (ativo = true);

-- ============================================================
-- LEADS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Corretores can view their own leads" ON public.leads;
CREATE POLICY "Corretores can view their own leads"
  ON public.leads FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can create their own leads" ON public.leads;
CREATE POLICY "Corretores can create their own leads"
  ON public.leads FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can update their own leads" ON public.leads;
CREATE POLICY "Corretores can update their own leads"
  ON public.leads FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can delete their own leads" ON public.leads;
CREATE POLICY "Corretores can delete their own leads"
  ON public.leads FOR DELETE
  USING (auth.uid() = corretor_id);

-- ============================================================
-- REVIEW_LINKS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Corretores podem criar seus próprios links" ON public.review_links;
CREATE POLICY "Corretores podem criar seus próprios links"
  ON public.review_links FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem ver seus próprios links" ON public.review_links;
CREATE POLICY "Corretores podem ver seus próprios links"
  ON public.review_links FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Public can validate active review tokens" ON public.review_links;
CREATE POLICY "Public can validate active review tokens"
  ON public.review_links FOR SELECT
  USING (used = false AND expires_at > now());

DROP POLICY IF EXISTS "Public can mark review token used once" ON public.review_links;
CREATE POLICY "Public can mark review token used once"
  ON public.review_links FOR UPDATE
  USING (used = false AND expires_at > now())
  WITH CHECK (used = true);

-- ============================================================
-- REVIEWS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Corretores podem ver seus próprios reviews" ON public.reviews;
CREATE POLICY "Corretores podem ver seus próprios reviews"
  ON public.reviews FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem atualizar seus próprios reviews" ON public.reviews;
CREATE POLICY "Corretores podem atualizar seus próprios reviews"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Qualquer pessoa pode criar review com link válido" ON public.reviews;
CREATE POLICY "Qualquer pessoa pode criar review com link válido"
  ON public.reviews FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- CLIENT_PHOTOS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Corretores can view their own photos" ON public.client_photos;
CREATE POLICY "Corretores can view their own photos"
  ON public.client_photos FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can create their own photos" ON public.client_photos;
CREATE POLICY "Corretores can create their own photos"
  ON public.client_photos FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can update their own photos" ON public.client_photos;
CREATE POLICY "Corretores can update their own photos"
  ON public.client_photos FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores can delete their own photos" ON public.client_photos;
CREATE POLICY "Corretores can delete their own photos"
  ON public.client_photos FOR DELETE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Active photos are publicly visible" ON public.client_photos;
CREATE POLICY "Active photos are publicly visible"
  ON public.client_photos FOR SELECT
  USING (is_active = true);

-- ============================================================
-- PUSH_TOKENS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can view their own push tokens"
  ON public.push_tokens FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can insert their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can insert their own push tokens"
  ON public.push_tokens FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can update their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can update their own push tokens"
  ON public.push_tokens FOR UPDATE
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Users can delete their own push tokens" ON public.push_tokens;
CREATE POLICY "Users can delete their own push tokens"
  ON public.push_tokens FOR DELETE
  USING (auth.uid() = corretor_id);

-- ============================================================
-- FEATURED_PROPERTY_METRICS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Corretores podem ver suas próprias métricas de patrocinado" ON public.featured_property_metrics;
CREATE POLICY "Corretores podem ver suas próprias métricas de patrocinado"
  ON public.featured_property_metrics FOR SELECT
  USING (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem inserir suas próprias métricas" ON public.featured_property_metrics;
CREATE POLICY "Corretores podem inserir suas próprias métricas"
  ON public.featured_property_metrics FOR INSERT
  WITH CHECK (auth.uid() = corretor_id);

DROP POLICY IF EXISTS "Corretores podem atualizar suas próprias métricas" ON public.featured_property_metrics;
CREATE POLICY "Corretores podem atualizar suas próprias métricas"
  ON public.featured_property_metrics FOR UPDATE
  USING (auth.uid() = corretor_id);

-- ============================================================
-- IMOBIZAP_CARE_CONTRIBUTIONS RLS POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Users can view their own contributions" ON public.imobizap_care_contributions;
CREATE POLICY "Users can view their own contributions"
  ON public.imobizap_care_contributions FOR SELECT
  USING (auth.uid() = corretor_id);

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

-- Create storage buckets (if they don't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('vcards', 'vcards', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('imoveis', 'imoveis', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('review-photos', 'review-photos', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- STORAGE POLICIES
-- ============================================================

-- AVATARS BUCKET POLICIES

DROP POLICY IF EXISTS "Avatars are publicly accessible" ON storage.objects;
CREATE POLICY "Avatars are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- VCARDS BUCKET POLICIES

DROP POLICY IF EXISTS "VCards are publicly accessible" ON storage.objects;
CREATE POLICY "VCards are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'vcards');

DROP POLICY IF EXISTS "Users can upload their own vcard" ON storage.objects;
CREATE POLICY "Users can upload their own vcard"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'vcards' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update their own vcard" ON storage.objects;
CREATE POLICY "Users can update their own vcard"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'vcards' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete their own vcard" ON storage.objects;
CREATE POLICY "Users can delete their own vcard"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'vcards' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- IMOVEIS BUCKET POLICIES

DROP POLICY IF EXISTS "Property images are publicly accessible" ON storage.objects;
CREATE POLICY "Property images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'imoveis');

DROP POLICY IF EXISTS "Users can upload property images" ON storage.objects;
CREATE POLICY "Users can upload property images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'imoveis' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update property images" ON storage.objects;
CREATE POLICY "Users can update property images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'imoveis' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can delete property images" ON storage.objects;
CREATE POLICY "Users can delete property images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'imoveis' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- REVIEW-PHOTOS BUCKET POLICIES

DROP POLICY IF EXISTS "Review photos are publicly accessible" ON storage.objects;
CREATE POLICY "Review photos are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'review-photos');

DROP POLICY IF EXISTS "Anyone can upload review photos" ON storage.objects;
CREATE POLICY "Anyone can upload review photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'review-photos');

-- ============================================================
-- AUTH TRIGGER (Run separately in Supabase Dashboard)
-- ============================================================
-- This creates profile automatically when user signs up
-- Must be run with superuser privileges in the Supabase SQL Editor:

/*
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
*/

-- ============================================================
-- End of File 4
-- ============================================================
