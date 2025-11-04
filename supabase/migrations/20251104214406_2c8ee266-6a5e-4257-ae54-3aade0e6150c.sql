-- Tornar o bucket avatars público para permitir acesso direto às fotos de perfil
UPDATE storage.buckets 
SET public = true 
WHERE id = 'avatars';