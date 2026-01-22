-- View pública segura que oculta dados pessoais sensíveis
-- Esta view será usada por queries públicas/anônimas
CREATE OR REPLACE VIEW public.public_reviews AS
SELECT 
  id,
  corretor_id,
  rating,
  approved,
  anonymous,
  submitted_at,
  corretor_response,
  CASE 
    WHEN anonymous = true THEN 'Cliente'
    ELSE reviewer_name 
  END as reviewer_name,
  comment,
  photo_url,
  created_at
  -- Campos sensíveis NÃO incluídos: reviewer_email, reviewer_phone, review_link_id
FROM reviews
WHERE approved = true;

-- Comentário para documentação
COMMENT ON VIEW public.public_reviews IS 'View pública de reviews aprovados. Oculta email/phone para proteção de PII.';

-- Garantir que a view seja acessível anonimamente (mesma lógica da policy original)
GRANT SELECT ON public.public_reviews TO anon;
GRANT SELECT ON public.public_reviews TO authenticated;