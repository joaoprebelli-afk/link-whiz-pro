-- Adicionar coluna imovel_id na tabela leads
ALTER TABLE public.leads
ADD COLUMN imovel_id uuid REFERENCES public.imoveis(id) ON DELETE SET NULL;

-- Criar índice para melhorar performance de queries
CREATE INDEX idx_leads_imovel_id ON public.leads(imovel_id);

-- Comentário descritivo
COMMENT ON COLUMN public.leads.imovel_id IS 'Imóvel específico ao qual este lead está vinculado (opcional)';