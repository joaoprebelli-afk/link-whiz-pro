// Plan limits configuration for ImobiZap - Plano Corretor Autônomo

export const PLAN_AUTONOMO = {
  name: 'autonomo',
  displayName: 'Plano Corretor Autônomo',
  price: 49,
  limits: {
    leads: 250,
    imoveis: 5,
    featuredProperties: 1, // Only 1 featured property at a time
  },
  warnings: {
    leadsThreshold: 0.8, // 80% = 200 leads
  }
};

// Helper functions to check plan status
export const isAutonomo = (profile: { plan?: string | null } | null): boolean => {
  return profile?.plan === 'autonomo';
};

export const isFree = (profile: { plan?: string | null } | null): boolean => {
  return !profile?.plan || profile.plan === 'free' || profile.plan === 'gratuito';
};

// Lead limit helpers
export const getLeadsLimit = (): number => PLAN_AUTONOMO.limits.leads;
export const getLeadsWarningThreshold = (): number => Math.floor(PLAN_AUTONOMO.limits.leads * PLAN_AUTONOMO.warnings.leadsThreshold);

export const getLeadsLimitStatus = (currentLeads: number): {
  isAtLimit: boolean;
  isNearLimit: boolean;
  remaining: number;
  percentage: number;
} => {
  const limit = PLAN_AUTONOMO.limits.leads;
  const threshold = getLeadsWarningThreshold();
  
  return {
    isAtLimit: currentLeads >= limit,
    isNearLimit: currentLeads >= threshold && currentLeads < limit,
    remaining: Math.max(0, limit - currentLeads),
    percentage: Math.min(100, (currentLeads / limit) * 100),
  };
};

// Imoveis limit helpers
export const getImoveisLimit = (): number => PLAN_AUTONOMO.limits.imoveis;

export const getImoveisLimitStatus = (currentImoveis: number): {
  isAtLimit: boolean;
  remaining: number;
  percentage: number;
} => {
  const limit = PLAN_AUTONOMO.limits.imoveis;
  
  return {
    isAtLimit: currentImoveis >= limit,
    remaining: Math.max(0, limit - currentImoveis),
    percentage: Math.min(100, (currentImoveis / limit) * 100),
  };
};

// Featured property helpers
export const getFeaturedLimit = (): number => PLAN_AUTONOMO.limits.featuredProperties;
