-- Adicionar novas colunas à tabela imoveis
ALTER TABLE public.imoveis 
ADD COLUMN status_construcao text,
ADD COLUMN vista text,
ADD COLUMN condicao_geral text,
ADD COLUMN caracteristicas_extras text[],
ADD COLUMN entrega_prevista text;