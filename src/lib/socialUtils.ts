/**
 * Normaliza URLs de redes sociais
 * Se o usuário inserir URL completa, usa como está
 * Se inserir apenas username/perfil, converte para URL completa
 */

export const normalizeSocialUrl = (platform: 'instagram' | 'website', input: string): string => {
  if (!input || input.trim() === '') return '';
  
  const trimmed = input.trim();
  
  // Se já é uma URL completa, retorna como está
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  
  // Remove @ se existir
  let username = trimmed.replace(/^@/, '');
  
  // Detecta e remove domínios já presentes no input para evitar duplicação
  switch (platform) {
    case 'instagram':
      // Remove instagram.com se já estiver presente
      if (username.includes('instagram.com/')) {
        username = username.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '');
        return `https://instagram.com/${username}`;
      }
      return `https://instagram.com/${username}`;
      
    case 'website':
      // Para websites, adiciona https:// se não tiver protocolo
      return `https://${username}`;
      
    default:
      return trimmed;
  }
};

/**
 * Normaliza objeto de redes sociais
 */
export const normalizeSocialLinks = (redes: {
  instagram?: string;
  website?: string;
}) => {
  return {
    instagram: redes.instagram ? normalizeSocialUrl('instagram', redes.instagram) : '',
    website: redes.website ? normalizeSocialUrl('website', redes.website) : ''
  };
};
