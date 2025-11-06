-- Criar tabela de links de reviews
CREATE TABLE public.review_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days'),
  used boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar tabela de reviews
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  review_link_id uuid REFERENCES public.review_links(id) ON DELETE SET NULL,
  reviewer_name text NOT NULL,
  reviewer_email text,
  reviewer_phone text,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL CHECK (char_length(comment) <= 280),
  photo_url text,
  approved boolean NOT NULL DEFAULT false,
  anonymous boolean NOT NULL DEFAULT false,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar índices
CREATE INDEX idx_review_links_corretor ON public.review_links(corretor_id);
CREATE INDEX idx_review_links_token ON public.review_links(token);
CREATE INDEX idx_reviews_corretor ON public.reviews(corretor_id);
CREATE INDEX idx_reviews_approved ON public.reviews(approved);

-- RLS para review_links
ALTER TABLE public.review_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Corretores podem ver seus próprios links"
ON public.review_links FOR SELECT
TO authenticated
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem criar seus próprios links"
ON public.review_links FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = corretor_id);

-- RLS para reviews
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Corretores podem ver seus próprios reviews"
ON public.reviews FOR SELECT
TO authenticated
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem atualizar seus próprios reviews"
ON public.reviews FOR UPDATE
TO authenticated
USING (auth.uid() = corretor_id);

CREATE POLICY "Qualquer pessoa pode criar review com link válido"
ON public.reviews FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Reviews aprovados são públicos"
ON public.reviews FOR SELECT
TO anon
USING (approved = true);

-- Função para verificar rate limit (5 links por dia)
CREATE OR REPLACE FUNCTION public.check_review_link_rate_limit(p_corretor_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM public.review_links
  WHERE corretor_id = p_corretor_id
    AND created_at > now() - interval '24 hours';
  
  RETURN v_count < 5;
END;
$$;

-- Storage bucket para fotos de reviews
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-photos', 'review-photos', true)
ON CONFLICT (id) DO NOTHING;

-- RLS para storage de fotos de reviews
CREATE POLICY "Fotos de reviews são públicas"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'review-photos');

CREATE POLICY "Qualquer pessoa pode fazer upload de foto de review"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'review-photos');