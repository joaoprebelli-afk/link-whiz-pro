import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export const Hero = () => {
  return (
    <section className="pt-32 pb-20 px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
      
      <div className="container mx-auto max-w-5xl text-center relative">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-3 animate-fade-in max-w-full">
          <span className="text-xs sm:text-sm font-medium text-primary text-center">
            🧪 Versão Beta do ImobiZap — <span className="hidden sm:inline">lançada em </span>outubro de 2025
          </span>
        </div>
        
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6 animate-fade-in">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">100% Grátis para começar</span>
        </div>
        
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-6 font-bold leading-tight px-2">
          Do Anúncio ao WhatsApp,{" "}
          <span className="text-primary">Sem Escalas.</span>
        </h1>
        
        <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed px-2">
          Crie seu link profissional gratuito e transforme cliques em conversas reais no WhatsApp.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-4">
          <Button asChild variant="hero" size="lg" className="text-sm sm:text-base md:text-lg h-12 sm:h-14 px-6 sm:px-8 w-full sm:w-auto">
            <Link to="/login" className="flex items-center justify-center gap-2">
              <span className="whitespace-nowrap">Criar meu Link Grátis</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-sm sm:text-base md:text-lg h-12 sm:h-14 px-6 sm:px-8 w-full sm:w-auto">
            <a href="#como-funciona" className="whitespace-nowrap">
              Ver como funciona
            </a>
          </Button>
        </div>

        <p className="text-sm text-muted-foreground mb-16">
          Sem cartão, sem pegadinhas. O plano gratuito já está ativo!
        </p>

        <div className="mt-16 p-4 sm:p-8 bg-card rounded-2xl border border-primary/20 shadow-glow backdrop-blur-sm">
          <p className="text-xs sm:text-sm text-muted-foreground mb-4">Exemplo de link:</p>
          <div className="bg-background/80 rounded-lg p-3 sm:p-4 font-mono text-primary text-sm md:text-base font-semibold break-all">
            imobizap.app/seu-nome
          </div>
        </div>
      </div>
    </section>
  );
};
