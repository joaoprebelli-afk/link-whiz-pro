-- Tornar o bucket de imóveis público para permitir visualização das fotos
UPDATE storage.buckets 
SET public = true 
WHERE id = 'imoveis';

-- Criar política para permitir visualização pública das fotos de imóveis
CREATE POLICY "Fotos de imóveis são públicas"
ON storage.objects
FOR SELECT
USING (bucket_id = 'imoveis');

-- Garantir que as políticas de upload e update estejam corretas
DROP POLICY IF EXISTS "Corretores podem fazer upload de fotos" ON storage.objects;
CREATE POLICY "Corretores podem fazer upload de fotos"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Corretores podem atualizar suas fotos" ON storage.objects;
CREATE POLICY "Corretores podem atualizar suas fotos"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Corretores podem deletar suas fotos" ON storage.objects;
CREATE POLICY "Corretores podem deletar suas fotos"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'imoveis' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);