-- Create public read policy for profiles table
CREATE POLICY "Public can view profiles for public pages"
ON public.profiles
FOR SELECT
TO anon
USING (true);

-- Ensure authenticated users can also read profiles
CREATE POLICY "Authenticated users can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);