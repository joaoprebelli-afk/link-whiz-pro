
-- Add address fields to imoveis table
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS endereco_completo text;
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS estado text;
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS cep text;
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS place_id text;
