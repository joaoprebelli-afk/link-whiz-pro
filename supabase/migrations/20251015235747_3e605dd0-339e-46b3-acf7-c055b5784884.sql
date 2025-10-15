-- Add public read policy for links table to enable link sharing
-- This allows anyone (authenticated or not) to view links
CREATE POLICY "Public links are viewable by anyone" 
ON public.links 
FOR SELECT 
USING (true);