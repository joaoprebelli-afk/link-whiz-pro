// Plan configuration for ImobiZap - Single Pro Plan (Beta Phase)
// Durante o beta, todos os usuários têm acesso ao Plano Profissional completo

export const PLAN_PRO = {
  id: 'pro',
  name: 'Plano Profissional',
  description: 'Para corretores que querem presença digital profissional',
  price: 49,
  currency: 'BRL',
  interval: 'month' as const,
  
  features: [
    'Até 10 imóveis no total',
    '8 ativos (2 destaque + 6 regulares)',
    '2 arquivados/rascunhos',
    'Até 10 fotos por imóvel',
    'Leads ilimitados',
    'Métricas detalhadas (30 dias)',
    'Perfil profissional completo',
    'QR Code + vCard',
    'Reviews ilimitados',
    'Notificações por email e push',
    'Sem marca d\'água ImobiZap'
  ],
  
  limits: {
    imoveis: 8, // 2 destaque + 6 regulares (ativos na /slug)
    fotosPerImovel: 10,
    leads: -1, // -1 = ilimitado
    featuredProperties: 2, // 1 hero + 1 secundário
    metricsRetentionDays: 30,
    reviews: -1, // -1 = ilimitado
    canRemoveBranding: true,
    archivedProperties: 2, // máximo de arquivados/rascunhos
    totalProperties: 10, // limite total absoluto
  }
};

// Tipo para os limites do plano
export type PlanLimits = typeof PLAN_PRO.limits;

/**
 * Retorna os limites do plano do usuário
 * Durante o beta, todos os usuários têm limites Pro
 */
export function getPlanLimits(planType?: string | null): PlanLimits {
  // Por enquanto só existe Pro
  // Todos os users (incluindo 'free' no banco) têm limites Pro durante beta
  return PLAN_PRO.limits;
}

/**
 * Verifica se o plano do usuário está ativo
 * Durante o beta, todos têm acesso Pro
 */
export function isPlanActive(profile: { 
  plan?: string | null;
  subscription_status?: string | null;
} | null): boolean {
  // Durante beta, todos têm acesso Pro
  return true;
  
  // Futura implementação quando houver billing:
  // return profile?.subscription_status === 'active' || 
  //        profile?.subscription_status === 'trialing';
}

/**
 * Verifica se o usuário está no plano Pro
 */
export function isPro(profile: { plan?: string | null } | null): boolean {
  return profile?.plan === 'pro';
}

/**
 * Verifica se o usuário está próximo do limite de imóveis (80%+)
 */
export function isNearImoveisLimit(currentCount: number, planType?: string | null): boolean {
  const limits = getPlanLimits(planType);
  return currentCount >= Math.floor(limits.imoveis * 0.8);
}

/**
 * Verifica se o usuário atingiu o limite de imóveis
 */
export function isAtImoveisLimit(currentCount: number, planType?: string | null): boolean {
  const limits = getPlanLimits(planType);
  return currentCount >= limits.imoveis;
}

/**
 * Verifica se o usuário atingiu o limite de fotos por imóvel
 */
export function isAtPhotosLimit(currentCount: number, planType?: string | null): boolean {
  const limits = getPlanLimits(planType);
  return currentCount >= limits.fotosPerImovel;
}

// ============================================
// Legacy exports (para compatibilidade)
// ============================================

/** @deprecated Use PLAN_PRO instead */
export const PLAN_AUTONOMO = {
  name: 'autonomo',
  displayName: 'Plano Corretor Autônomo',
  price: 49,
  limits: {
    leads: PLAN_PRO.limits.leads,
    imoveis: PLAN_PRO.limits.imoveis,
    featuredProperties: PLAN_PRO.limits.featuredProperties,
  },
  warnings: {
    leadsThreshold: 0.8,
  }
};

/** @deprecated Use isPro instead */
export const isAutonomo = (profile: { plan?: string | null } | null): boolean => {
  return profile?.plan === 'autonomo' || profile?.plan === 'pro';
};

/** @deprecated */
export const isFree = (profile: { plan?: string | null } | null): boolean => {
  return !profile?.plan || profile.plan === 'free' || profile.plan === 'gratuito';
};

/** @deprecated Use getPlanLimits().leads instead */
export const getLeadsLimit = (): number => PLAN_PRO.limits.leads;

/** @deprecated */
export const getLeadsWarningThreshold = (): number => {
  const limit = PLAN_PRO.limits.leads;
  if (limit === -1) return Infinity;
  return Math.floor(limit * 0.8);
};

/** @deprecated */
export const getLeadsLimitStatus = (currentLeads: number): {
  isAtLimit: boolean;
  isNearLimit: boolean;
  remaining: number;
  percentage: number;
} => {
  const limit = PLAN_PRO.limits.leads;
  // Com leads ilimitados, nunca atinge limite
  if (limit === -1) {
    return {
      isAtLimit: false,
      isNearLimit: false,
      remaining: Infinity,
      percentage: 0,
    };
  }
  const threshold = getLeadsWarningThreshold();
  return {
    isAtLimit: currentLeads >= limit,
    isNearLimit: currentLeads >= threshold && currentLeads < limit,
    remaining: Math.max(0, limit - currentLeads),
    percentage: Math.min(100, (currentLeads / limit) * 100),
  };
};

/** @deprecated Use getPlanLimits().imoveis instead */
export const getImoveisLimit = (): number => PLAN_PRO.limits.imoveis;

/** @deprecated */
export const getImoveisLimitStatus = (currentImoveis: number): {
  isAtLimit: boolean;
  remaining: number;
  percentage: number;
} => {
  const limit = PLAN_PRO.limits.imoveis;
  return {
    isAtLimit: currentImoveis >= limit,
    remaining: Math.max(0, limit - currentImoveis),
    percentage: Math.min(100, (currentImoveis / limit) * 100),
  };
};

/** @deprecated Use getPlanLimits().featuredProperties instead */
export const getFeaturedLimit = (): number => PLAN_PRO.limits.featuredProperties;
