-- Recriar view com SECURITY INVOKER para respeitar RLS do usuário que consulta
DROP VIEW IF EXISTS public.public_reviews;

CREATE VIEW public.public_reviews 
WITH (security_invoker = true)
AS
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
FROM reviews
WHERE approved = true;

COMMENT ON VIEW public.public_reviews IS 'View pública de reviews aprovados. Oculta email/phone para proteção de PII. Usa SECURITY INVOKER.';

GRANT SELECT ON public.public_reviews TO anon;
GRANT SELECT ON public.public_reviews TO authenticated;