-- Adicionar coluna slug na tabela imoveis
ALTER TABLE public.imoveis
ADD COLUMN slug text UNIQUE;

-- Criar índice para melhorar performance de queries por slug
CREATE INDEX idx_imoveis_slug ON public.imoveis(slug);

-- Função para gerar slug a partir do título
CREATE OR REPLACE FUNCTION public.generate_imovel_slug(p_titulo text, p_id uuid)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_base_slug text;
  v_slug text;
  v_counter integer := 1;
  v_exists boolean;
BEGIN
  -- Normalizar título para slug
  v_base_slug := lower(trim(p_titulo));
  v_base_slug := regexp_replace(v_base_slug, '[^a-z0-9\s-]', '', 'g');
  v_base_slug := regexp_replace(v_base_slug, '\s+', '-', 'g');
  v_base_slug := regexp_replace(v_base_slug, '-+', '-', 'g');
  v_base_slug := trim(both '-' from v_base_slug);
  
  -- Limitar tamanho
  v_base_slug := substring(v_base_slug from 1 for 50);
  
  v_slug := v_base_slug;
  
  -- Verificar se slug já existe (excluindo o próprio imóvel)
  LOOP
    SELECT EXISTS(
      SELECT 1 FROM public.imoveis 
      WHERE slug = v_slug AND id != p_id
    ) INTO v_exists;
    
    EXIT WHEN NOT v_exists;
    
    v_slug := v_base_slug || '-' || v_counter;
    v_counter := v_counter + 1;
  END LOOP;
  
  RETURN v_slug;
END;
$$;

-- Trigger para gerar slug automaticamente ao inserir/atualizar
CREATE OR REPLACE FUNCTION public.set_imovel_slug()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' OR (TG_OP = 'UPDATE' AND OLD.titulo != NEW.titulo) THEN
    NEW.slug := public.generate_imovel_slug(NEW.titulo, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_imovel_slug
BEFORE INSERT OR UPDATE ON public.imoveis
FOR EACH ROW
EXECUTE FUNCTION public.set_imovel_slug();

-- Gerar slugs para imóveis existentes
UPDATE public.imoveis
SET slug = public.generate_imovel_slug(titulo, id)
WHERE slug IS NULL;

-- Comentário descritivo
COMMENT ON COLUMN public.imoveis.slug IS 'Slug único para URL pública do imóvel';