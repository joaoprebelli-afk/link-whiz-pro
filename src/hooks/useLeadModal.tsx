import { useState, useCallback, createContext, useContext, ReactNode } from 'react';

// Types for lead modal
export type LeadIntent = 'CONTACT' | 'WHATSAPP';

export type LeadSource = 
  | 'PROFILE_CONTACT'
  | 'PROFILE_WHATSAPP'
  | 'PROFILE_STICKY_WHATSAPP'
  | 'FEATURED_INTEREST'
  | 'FEATURED_WHATSAPP'
  | 'OTHER_PROPERTY_INTEREST'
  | 'OTHER_PROPERTY_WHATSAPP'
  | 'PROPERTY_PAGE_INTEREST'
  | 'PROPERTY_PAGE_WHATSAPP'
  | 'STICKY_WHATSAPP';

export interface PropertyContext {
  propertyId: string;
  propertySlug?: string | null;
  propertyTitle?: string | null;
}

export interface LeadModalConfig {
  intent: LeadIntent;
  source: LeadSource;
  propertyContext?: PropertyContext | null;
  whatsappUrl?: string;
}

interface LeadModalState {
  isOpen: boolean;
  intent: LeadIntent;
  source: LeadSource;
  propertyContext: PropertyContext | null;
  whatsappUrl: string;
}

interface LeadModalContextType {
  // State
  state: LeadModalState;
  // Corretor info (set once per page)
  corretorId: string;
  corretorName: string;
  corretorPhone: string;
  corretorSlug: string;
  // Actions
  openLeadModal: (config: LeadModalConfig) => void;
  closeLeadModal: () => void;
  setCorretorInfo: (info: { 
    corretorId: string; 
    corretorName: string; 
    corretorPhone: string; 
    corretorSlug: string;
  }) => void;
}

const initialState: LeadModalState = {
  isOpen: false,
  intent: 'CONTACT',
  source: 'PROFILE_CONTACT',
  propertyContext: null,
  whatsappUrl: '',
};

const LeadModalContext = createContext<LeadModalContextType | null>(null);

export function LeadModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LeadModalState>(initialState);
  const [corretorId, setCorretorId] = useState('');
  const [corretorName, setCorretorName] = useState('');
  const [corretorPhone, setCorretorPhone] = useState('');
  const [corretorSlug, setCorretorSlug] = useState('');

  const setCorretorInfo = useCallback((info: { 
    corretorId: string; 
    corretorName: string; 
    corretorPhone: string; 
    corretorSlug: string;
  }) => {
    setCorretorId(info.corretorId);
    setCorretorName(info.corretorName);
    setCorretorPhone(info.corretorPhone);
    setCorretorSlug(info.corretorSlug);
  }, []);

  const openLeadModal = useCallback((config: LeadModalConfig) => {
    console.log('[LEAD_FLOW] open modal', config.source, config.intent, config.propertyContext?.propertySlug || 'no-property');
    
    setState({
      isOpen: true,
      intent: config.intent,
      source: config.source,
      propertyContext: config.propertyContext || null,
      whatsappUrl: config.whatsappUrl || '',
    });
  }, []);

  const closeLeadModal = useCallback(() => {
    setState(prev => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <LeadModalContext.Provider value={{
      state,
      corretorId,
      corretorName,
      corretorPhone,
      corretorSlug,
      openLeadModal,
      closeLeadModal,
      setCorretorInfo,
    }}>
      {children}
    </LeadModalContext.Provider>
  );
}

export function useLeadModal() {
  const context = useContext(LeadModalContext);
  if (!context) {
    throw new Error('useLeadModal must be used within a LeadModalProvider');
  }
  return context;
}

// Helper function to build WhatsApp URL
export function buildWhatsAppUrl(params: {
  phone: string;
  message?: string;
  propertyTitle?: string | null;
  propertyBairro?: string | null;
  propertyPreco?: number | null;
  propertyUrl?: string;
}): string {
  const cleanPhone = params.phone.replace(/\D/g, '');
  let url = `https://wa.me/${cleanPhone}`;
  
  if (params.message) {
    url += `?text=${encodeURIComponent(params.message)}`;
  } else if (params.propertyTitle) {
    // Build property-specific message
    const formatPrice = (price: number) => 
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }).format(price);
    
    let msg = `Olá! Vi o imóvel "${params.propertyTitle}"`;
    if (params.propertyBairro) msg += ` em ${params.propertyBairro}`;
    if (params.propertyPreco) msg += ` por ${formatPrice(params.propertyPreco)}`;
    msg += ` e gostaria de mais informações.`;
    if (params.propertyUrl) msg += `\n\n${params.propertyUrl}`;
    
    url += `?text=${encodeURIComponent(msg)}`;
  }
  
  return url;
}

// Source label for display
export const SOURCE_LABELS: Record<LeadSource, string> = {
  PROFILE_CONTACT: 'Perfil - Quero ser contactado',
  PROFILE_WHATSAPP: 'Perfil - WhatsApp (hero)',
  PROFILE_STICKY_WHATSAPP: 'Perfil - WhatsApp (sticky)',
  FEATURED_INTEREST: 'Imóvel Destaque - Tenho interesse',
  FEATURED_WHATSAPP: 'Imóvel Destaque - WhatsApp',
  OTHER_PROPERTY_INTEREST: 'Outro Imóvel - Tenho interesse',
  OTHER_PROPERTY_WHATSAPP: 'Outro Imóvel - WhatsApp',
  PROPERTY_PAGE_INTEREST: 'Página Imóvel - Tenho interesse',
  PROPERTY_PAGE_WHATSAPP: 'Página Imóvel - WhatsApp',
  STICKY_WHATSAPP: 'WhatsApp (sticky mobile)',
};
