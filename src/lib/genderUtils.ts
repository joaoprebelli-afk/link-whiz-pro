/**
 * Gender-aware text utilities for realtor profiles
 * Provides consistent gendered language throughout the application
 */

export type Gender = "M" | "F" | null;

export interface TermosGenero {
  profissao: string;           // corretor/corretora
  profissaoCapitalizado: string; // Corretor/Corretora
  artigoDemonstrativo: string; // este/esta
  doProfissional: string;      // do Corretor/da Corretora
  peloProfissional: string;    // pelo corretor/pela corretora
}

/**
 * Returns gender-appropriate terms based on realtor's gender
 * @param gender - 'M', 'F', or null (defaults to masculine)
 */
export const getTermosGenero = (gender: Gender): TermosGenero => {
  const isFeminino = gender === "F";

  return {
    profissao: isFeminino ? "corretora" : "corretor",
    profissaoCapitalizado: isFeminino ? "Corretora" : "Corretor",
    artigoDemonstrativo: isFeminino ? "esta" : "este",
    doProfissional: isFeminino ? "da Corretora" : "do Corretor",
    peloProfissional: isFeminino ? "pela corretora" : "pelo corretor",
  };
};

/**
 * Get badge label with gender-aware text
 */
export const getBadgeLabel = (badgeType: string, gender: Gender): string => {
  const termos = getTermosGenero(gender);
  
  switch (badgeType) {
    case "destaque":
      return `${termos.profissaoCapitalizado} em Destaque`;
    case "verificado":
      return "Verificado pelo CRECI"; // Neutral
    case "vip":
      return `${termos.profissaoCapitalizado} Premium`;
    case "profissional":
      return `${termos.profissaoCapitalizado} Profissional`;
    default:
      return termos.profissaoCapitalizado;
  }
};
