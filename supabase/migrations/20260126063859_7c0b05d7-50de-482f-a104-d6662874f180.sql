-- Adicionar coluna para marcar imóveis como arquivados
ALTER TABLE public.imoveis 
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ DEFAULT NULL;

-- Comentário explicativo
COMMENT ON COLUMN public.imoveis.archived_at IS 
'Data em que o imóvel foi arquivado. NULL = ativo. NOT NULL = arquivado (vendido, alugado, removido).';

-- Criar índice para performance nas queries de imóveis ativos
CREATE INDEX IF NOT EXISTS idx_imoveis_archived 
ON public.imoveis(corretor_id, archived_at) 
WHERE archived_at IS NULL;