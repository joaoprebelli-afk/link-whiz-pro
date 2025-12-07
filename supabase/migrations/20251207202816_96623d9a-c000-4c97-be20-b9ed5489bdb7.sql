-- Rename user_id to corretor_id in campaigns table
ALTER TABLE public.campaigns RENAME COLUMN user_id TO corretor_id;

-- Rename user_id to corretor_id in feedbacks table
ALTER TABLE public.feedbacks RENAME COLUMN user_id TO corretor_id;

-- Rename user_id to corretor_id in links table
ALTER TABLE public.links RENAME COLUMN user_id TO corretor_id;

-- Rename user_id to corretor_id in push_tokens table
ALTER TABLE public.push_tokens RENAME COLUMN user_id TO corretor_id;

-- Update RLS policies for campaigns
DROP POLICY IF EXISTS "Users can view their own campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Users can create their own campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Users can update their own campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Users can delete their own campaigns" ON public.campaigns;

CREATE POLICY "Users can view their own campaigns" ON public.campaigns FOR SELECT USING (auth.uid() = corretor_id);
CREATE POLICY "Users can create their own campaigns" ON public.campaigns FOR INSERT WITH CHECK (auth.uid() = corretor_id);
CREATE POLICY "Users can update their own campaigns" ON public.campaigns FOR UPDATE USING (auth.uid() = corretor_id);
CREATE POLICY "Users can delete their own campaigns" ON public.campaigns FOR DELETE USING (auth.uid() = corretor_id);

-- Update RLS policies for feedbacks
DROP POLICY IF EXISTS "Users can create their own feedbacks" ON public.feedbacks;
DROP POLICY IF EXISTS "Users can view their own feedbacks" ON public.feedbacks;

CREATE POLICY "Users can create their own feedbacks" ON public.feedbacks FOR INSERT WITH CHECK (auth.uid() = corretor_id);
CREATE POLICY "Users can view their own feedbacks" ON public.feedbacks FOR SELECT USING (auth.uid() = corretor_id);

-- Update RLS policies for links
DROP POLICY IF EXISTS "Users can view their own links" ON public.links;
DROP POLICY IF EXISTS "Users can insert their own links" ON public.links;
DROP POLICY IF EXISTS "Users can update their own links" ON public.links;
DROP POLICY IF EXISTS "Users can delete their own links" ON public.links;

CREATE POLICY "Users can view their own links" ON public.links FOR SELECT USING (auth.uid() = corretor_id);
CREATE POLICY "Users can insert their own links" ON public.links FOR INSERT WITH CHECK (auth.uid() = corretor_id);
CREATE POLICY "Users can update their own links" ON public.links FOR UPDATE USING (auth.uid() = corretor_id);
CREATE POLICY "Users can delete their own links" ON public.links FOR DELETE USING (auth.uid() = corretor_id);

-- Update RLS policies for push_tokens
DROP POLICY IF EXISTS "Users can view their own push tokens" ON public.push_tokens;
DROP POLICY IF EXISTS "Users can insert their own push tokens" ON public.push_tokens;
DROP POLICY IF EXISTS "Users can update their own push tokens" ON public.push_tokens;
DROP POLICY IF EXISTS "Users can delete their own push tokens" ON public.push_tokens;

CREATE POLICY "Users can view their own push tokens" ON public.push_tokens FOR SELECT USING (auth.uid() = corretor_id);
CREATE POLICY "Users can insert their own push tokens" ON public.push_tokens FOR INSERT WITH CHECK (auth.uid() = corretor_id);
CREATE POLICY "Users can update their own push tokens" ON public.push_tokens FOR UPDATE USING (auth.uid() = corretor_id);
CREATE POLICY "Users can delete their own push tokens" ON public.push_tokens FOR DELETE USING (auth.uid() = corretor_id);

-- Update RLS policy for profiles that references links.user_id
DROP POLICY IF EXISTS "Users can view own profile or public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Anonymous can view public profiles with active links" ON public.profiles;

CREATE POLICY "Users can view own profile or public profiles" ON public.profiles FOR SELECT USING (
  (auth.uid() = id) OR 
  (EXISTS (SELECT 1 FROM links WHERE links.corretor_id = profiles.id AND links.is_primary = true AND (links.expires_at IS NULL OR links.expires_at > now())))
);

CREATE POLICY "Anonymous can view public profiles with active links" ON public.profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM links WHERE links.corretor_id = profiles.id AND links.is_primary = true AND (links.expires_at IS NULL OR links.expires_at > now()))
);

-- Update database functions that use p_user_id parameter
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

-- Update get_public_link_and_profile function
CREATE OR REPLACE FUNCTION public.get_public_link_and_profile(slug_text text, alias_text text DEFAULT NULL::text)
RETURNS TABLE(phone_number text, message text, vcard_url text, type link_type, target_path text, slug text, full_name text, avatar_url text, cidade text, plan text, creci text, gender text, areas_atuacao text[], segmentos text[], bio_text text, redes jsonb, profile_photo text, banner_photo text, headline text, verified boolean, response_time text, video_url text, badges jsonb, whatsapp_number text, badge_type text, profile_id uuid)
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

-- Update get_user_id_by_slug function (keeping name for RPC compatibility, but internal logic uses corretor_id)
CREATE OR REPLACE FUNCTION public.get_user_id_by_slug(slug_text text, alias_text text DEFAULT NULL::text)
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