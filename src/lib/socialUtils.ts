/**
 * Normaliza URLs de redes sociais
 * Se o usuário inserir URL completa, usa como está
 * Se inserir apenas username/perfil, converte para URL completa
 */

export const normalizeSocialUrl = (platform: 'instagram' | 'linkedin' | 'facebook' | 'website', input: string): string => {
  if (!input || input.trim() === '') return '';
  
  const trimmed = input.trim();
  
  // Se já é uma URL completa, retorna como está
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  
  // Remove @ se existir
  const username = trimmed.replace(/^@/, '');
  
  // Converte para URL baseado na plataforma
  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${username}`;
    case 'facebook':
      return `https://facebook.com/${username}`;
    case 'linkedin':
      // LinkedIn normalmente usa /in/ para perfis pessoais
      if (username.includes('/')) {
        return `https://linkedin.com/${username}`;
      }
      return `https://linkedin.com/in/${username}`;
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
  linkedin?: string;
  facebook?: string;
  website?: string;
}) => {
  return {
    instagram: redes.instagram ? normalizeSocialUrl('instagram', redes.instagram) : '',
    linkedin: redes.linkedin ? normalizeSocialUrl('linkedin', redes.linkedin) : '',
    facebook: redes.facebook ? normalizeSocialUrl('facebook', redes.facebook) : '',
    website: redes.website ? normalizeSocialUrl('website', redes.website) : ''
  };
};
