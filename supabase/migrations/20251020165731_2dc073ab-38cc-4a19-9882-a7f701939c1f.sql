-- Adicionar novos campos à tabela leads
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS budget numeric,
ADD COLUMN IF NOT EXISTS valor_entrada numeric,
ADD COLUMN IF NOT EXISTS financiamento_aprovado boolean DEFAULT false;

-- Remover policy existente se houver e criar nova para leitura pública dos imóveis
DROP POLICY IF EXISTS "Imóveis ativos são visíveis publicamente" ON public.imoveis;

CREATE POLICY "Imóveis ativos são visíveis publicamente"
ON public.imoveis
FOR SELECT
USING (ativo = true);