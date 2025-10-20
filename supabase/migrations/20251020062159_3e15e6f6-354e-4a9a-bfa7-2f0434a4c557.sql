-- Create imoveis table
CREATE TABLE public.imoveis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  descricao text,
  tipo text NOT NULL,
  preco numeric NOT NULL,
  bairro text,
  cidade text,
  fotos text[] DEFAULT ARRAY[]::text[],
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.imoveis ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Corretores can only manage their own properties
CREATE POLICY "Corretores can view their own properties"
ON public.imoveis
FOR SELECT
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own properties"
ON public.imoveis
FOR INSERT
WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own properties"
ON public.imoveis
FOR UPDATE
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own properties"
ON public.imoveis
FOR DELETE
USING (auth.uid() = corretor_id);

-- Trigger to update updated_at
CREATE TRIGGER update_imoveis_updated_at
BEFORE UPDATE ON public.imoveis
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for property photos
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'imoveis') THEN
    INSERT INTO storage.buckets (id, name, public) VALUES ('imoveis', 'imoveis', true);
  END IF;
END $$;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Property photos are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own property photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own property photos" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own property photos" ON storage.objects;

-- Create storage policies for imoveis bucket
CREATE POLICY "Property photos are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'imoveis');

CREATE POLICY "Users can upload their own property photos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own property photos" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own property photos"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'imoveis'
  AND auth.uid()::text = (storage.foldername(name))[1]
);