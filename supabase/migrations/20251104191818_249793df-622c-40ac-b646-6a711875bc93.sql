-- ============================================
-- SECURITY FIX: RLS Policies for Profiles
-- ============================================

-- Drop existing permissive policies
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public can view profiles for public pages" ON public.profiles;

-- Create restrictive policy for authenticated users (own profile OR public profiles with active links)
CREATE POLICY "Users can view own profile or public profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  auth.uid() = id 
  OR EXISTS (
    SELECT 1 FROM public.links 
    WHERE links.user_id = profiles.id 
    AND links.is_primary = true
    AND (links.expires_at IS NULL OR links.expires_at > now())
  )
);

-- Create restrictive policy for anonymous users (only public profiles with active primary links)
CREATE POLICY "Anonymous can view public profiles with active links"
ON public.profiles
FOR SELECT
TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.links 
    WHERE links.user_id = profiles.id 
    AND links.is_primary = true
    AND (links.expires_at IS NULL OR links.expires_at > now())
  )
);

-- ============================================
-- SECURITY FIX: Storage Bucket Policies
-- ============================================

-- Make avatars bucket private (update existing bucket)
UPDATE storage.buckets 
SET public = false 
WHERE id = 'avatars';

-- Make imoveis bucket private (update existing bucket)
UPDATE storage.buckets 
SET public = false 
WHERE id = 'imoveis';

-- Drop existing storage policies if they exist
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own property photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own property photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own property photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view property photos" ON storage.objects;

-- RLS policies for avatars bucket
CREATE POLICY "Users can upload their own avatar"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own avatar"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Anyone can view avatars"
ON storage.objects
FOR SELECT
USING (bucket_id = 'avatars');

-- RLS policies for imoveis bucket
CREATE POLICY "Users can upload their own property photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own property photos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own property photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Anyone can view property photos"
ON storage.objects
FOR SELECT
USING (bucket_id = 'imoveis');