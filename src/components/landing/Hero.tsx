import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import { EarlyAdopterBadge } from "@/components/EarlyAdopterBadge";

export const Hero = () => {
  return (
    <section className="pt-24 md:pt-32 pb-8 md:pb-20 px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />

      <div className="container mx-auto max-w-5xl text-center relative">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6 animate-fade-in">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">Teste grátis por 30 dias — sem cartão de crédito</span>
        </div>

        {/* Mobile-optimized headline */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-6 font-bold leading-tight px-2">
          <span className="md:hidden">
            Seu site profissional de corretor{" "}
            <span className="text-primary">por R$ 49/mês</span>
          </span>
          <span className="hidden md:inline">
            O site que faltava pra você passar credibilidade{" "}
            <span className="text-primary">pros seus clientes</span>
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-8 md:mb-10 max-w-3xl mx-auto leading-relaxed px-2">
          Chega de mandar link de portal. Tenha seu próprio site com seus imóveis, sua marca e seus leads.
          <br className="hidden sm:block" />
          Pronto em 5 minutos, direto do celular.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-4">
          <Button asChild variant="hero" size="lg" className="text-sm sm:text-base md:text-lg h-12 sm:h-14 px-6 sm:px-8 w-full sm:w-auto min-h-[44px]">
            <Link to="/login" className="flex items-center justify-center gap-2">
              <span className="whitespace-nowrap">Começar meu teste grátis</span>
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
              <span className="whitespace-nowrap">Ver exemplo de site</span>
              <ExternalLink className="w-4 h-4 flex-shrink-0" />
            </a>
          </Button>
        </div>

        <EarlyAdopterBadge />

        <div className="flex justify-center text-sm text-muted-foreground mt-6 mb-8 md:mb-16">
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Sem mensalidade nos primeiros 30 dias</span>
          </div>
        </div>

        <div className="mt-8 md:mt-16 p-4 sm:p-8 bg-card rounded-2xl border border-primary/20 shadow-glow backdrop-blur-sm">
          <p className="text-xs sm:text-sm text-muted-foreground mb-4">Seu endereço profissional na internet:</p>
          <div className="bg-background/80 rounded-lg p-3 sm:p-4 font-mono text-primary text-sm md:text-base font-semibold break-all">
            imobizap.app/seu-nome
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Compartilhe no WhatsApp, no Instagram, no cartão de visita
          </p>
        </div>
      </div>
    </section>
  );
};
