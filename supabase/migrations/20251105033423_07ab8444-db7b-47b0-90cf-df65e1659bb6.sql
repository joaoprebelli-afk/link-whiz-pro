-- Adicionar campo foto_capa aos imóveis para identificar a foto principal
ALTER TABLE imoveis ADD COLUMN IF NOT EXISTS foto_capa TEXT;

-- Comentário: foto_capa será o índice (0-4) da foto principal no array fotos
-- Se NULL, primeira foto é a capa por padrão