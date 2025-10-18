-- Add email_profissional and vcard_url columns to links table
ALTER TABLE public.links 
ADD COLUMN IF NOT EXISTS email_profissional TEXT,
ADD COLUMN IF NOT EXISTS vcard_url TEXT;

-- Create storage bucket for vcards
INSERT INTO storage.buckets (id, name, public)
VALUES ('vcards', 'vcards', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to vcards
CREATE POLICY "Public vcard access"
ON storage.objects FOR SELECT
USING (bucket_id = 'vcards');

-- Allow authenticated users to upload their own vcards
CREATE POLICY "Users can upload their own vcards"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'vcards' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow authenticated users to update their own vcards
CREATE POLICY "Users can update their own vcards"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'vcards' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);