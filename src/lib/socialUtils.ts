/**
 * Normaliza URLs de redes sociais
 * Se o usuário inserir URL completa, usa como está
 * Se inserir apenas username/perfil, converte para URL completa
 */

export const normalizeSocialUrl = (platform: 'instagram' | 'website' | 'linkedin' | 'facebook' | 'tiktok' | 'youtube', input: string): string => {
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
      if (username.includes('instagram.com/')) {
        username = username.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '');
        return `https://instagram.com/${username}`;
      }
      return `https://instagram.com/${username}`;
      
    case 'linkedin':
      if (username.includes('linkedin.com/')) {
        username = username.replace(/^(https?:\/\/)?(www\.)?linkedin\.com\/in\//, '');
        return `https://linkedin.com/in/${username}`;
      }
      return `https://linkedin.com/in/${username}`;
      
    case 'facebook':
      if (username.includes('facebook.com/')) {
        username = username.replace(/^(https?:\/\/)?(www\.)?facebook\.com\//, '');
        return `https://facebook.com/${username}`;
      }
      return `https://facebook.com/${username}`;
      
    case 'tiktok':
      if (username.includes('tiktok.com/')) {
        username = username.replace(/^(https?:\/\/)?(www\.)?tiktok\.com\/@?/, '');
        return `https://tiktok.com/@${username}`;
      }
      return `https://tiktok.com/@${username}`;
      
    case 'youtube':
      if (username.includes('youtube.com/')) {
        username = username.replace(/^(https?:\/\/)?(www\.)?youtube\.com\/(@|channel\/|c\/)?/, '');
        return `https://youtube.com/@${username}`;
      }
      return `https://youtube.com/@${username}`;
      
    case 'website':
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
  linkedin?: string;
  facebook?: string;
  tiktok?: string;
  youtube?: string;
}) => {
  return {
    instagram: redes.instagram ? normalizeSocialUrl('instagram', redes.instagram) : '',
    website: redes.website ? normalizeSocialUrl('website', redes.website) : '',
    linkedin: redes.linkedin ? normalizeSocialUrl('linkedin', redes.linkedin) : '',
    facebook: redes.facebook ? normalizeSocialUrl('facebook', redes.facebook) : '',
    tiktok: redes.tiktok ? normalizeSocialUrl('tiktok', redes.tiktok) : '',
    youtube: redes.youtube ? normalizeSocialUrl('youtube', redes.youtube) : ''
  };
};
