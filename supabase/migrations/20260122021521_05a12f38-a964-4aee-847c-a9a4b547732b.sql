-- Migração: Atualizar todos os beta users para plano Pro
-- Durante o beta, todos os 31 usuários têm acesso completo ao Plano Profissional

-- Atualizar todos os usuários existentes para plano 'pro'
UPDATE public.profiles
SET 
  plan = 'pro',
  subscription_status = 'active',
  subscription_expires_at = NULL -- Sem expiração durante beta
WHERE 
  plan IN ('gratuito', 'free', 'autonomo') 
  OR plan IS NULL;

-- Adicionar comentários para documentação
COMMENT ON COLUMN public.profiles.plan IS 'Plano do usuário: pro (R$49/mês). Durante beta, todos os usuários têm acesso Pro completo.';
COMMENT ON COLUMN public.profiles.subscription_status IS 'Status da assinatura: active (padrão durante beta), trialing, canceled, expired.';