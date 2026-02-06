import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, ExternalLink, Sparkles, Users } from "lucide-react";
import { EarlyAdopterBadge } from "@/components/EarlyAdopterBadge";

export const Hero = () => {
  return (
    <section className="pt-24 md:pt-32 pb-8 md:pb-20 px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />

      <div className="container mx-auto max-w-5xl text-center relative">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-3 animate-fade-in max-w-full">
          <span className="text-xs sm:text-sm font-medium text-primary text-center">
            🧪 Versão Beta — <span className="hidden sm:inline">lançada em </span>outubro de 2025
          </span>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6 animate-fade-in">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">Grátis por 30 dias</span>
        </div>

        {/* Mobile-optimized headline */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-6 font-bold leading-tight px-2">
          <span className="md:hidden">
            Site + CRM + WhatsApp{" "}
            <span className="text-primary">por R$ 49/mês</span>
          </span>
          <span className="hidden md:inline">
            Seu Site Profissional de Imóveis{" "}
            <span className="text-primary">Pronto em 5 Minutos</span>
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-8 md:mb-10 max-w-3xl mx-auto leading-relaxed px-2">
          Perfil completo + Portfólio de imóveis + Captura automática de leads.
          <br className="hidden sm:block" />
          Tudo integrado com WhatsApp. Sem precisar de desenvolvedor.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-4">
          <Button asChild variant="hero" size="lg" className="text-sm sm:text-base md:text-lg h-12 sm:h-14 px-6 sm:px-8 w-full sm:w-auto min-h-[44px]">
            <Link to="/login" className="flex items-center justify-center gap-2">
              <span className="whitespace-nowrap">Criar Meu Site Grátis</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-sm sm:text-base md:text-lg h-12 sm:h-14 px-6 sm:px-8 w-full sm:w-auto min-h-[44px]">
            <a
              href="https://imobizap.app/joao-prebelli"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2"
            >
              <span className="whitespace-nowrap">Ver Exemplo Real</span>
              <ExternalLink className="w-4 h-4 flex-shrink-0" />
            </a>
          </Button>
        </div>

        <EarlyAdopterBadge />

        <div className="flex flex-col sm:flex-row gap-4 justify-center text-sm text-muted-foreground mt-6 mb-8 md:mb-16">
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Sem mensalidade nos primeiros 30 dias</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <span>31 corretores já estão usando</span>
          </div>
        </div>

        <div className="mt-8 md:mt-16 p-4 sm:p-8 bg-card rounded-2xl border border-primary/20 shadow-glow backdrop-blur-sm">
          <p className="text-xs sm:text-sm text-muted-foreground mb-4">Seu site fica assim:</p>
          <div className="bg-background/80 rounded-lg p-3 sm:p-4 font-mono text-primary text-sm md:text-base font-semibold break-all">
            imobizap.app/seu-nome
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Perfil profissional + portfólio de imóveis + captura de leads
          </p>
        </div>
      </div>
    </section>
  );
};
