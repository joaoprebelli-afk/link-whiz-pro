-- Add technical fields to imoveis table
ALTER TABLE public.imoveis
ADD COLUMN IF NOT EXISTS quartos integer,
ADD COLUMN IF NOT EXISTS banheiros integer,
ADD COLUMN IF NOT EXISTS metragem numeric,
ADD COLUMN IF NOT EXISTS andar text,
ADD COLUMN IF NOT EXISTS vagas integer,
ADD COLUMN IF NOT EXISTS mobilia text;

-- Add optional quality indicators
ALTER TABLE public.imoveis
ADD COLUMN IF NOT EXISTS walk_score integer,
ADD COLUMN IF NOT EXISTS transporte_proximo text;