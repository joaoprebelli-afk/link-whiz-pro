import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export const Hero = () => {
  return (
    <section className="pt-32 pb-20 px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
      
      <div className="container mx-auto max-w-5xl text-center relative">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6 animate-fade-in">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary">100% Grátis para começar</span>
        </div>
        
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl mb-6 font-bold leading-tight">
          Do Anúncio ao WhatsApp,{" "}
          <span className="text-primary">Sem Escalas.</span>
        </h1>
        
        <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
          Crie seu link profissional gratuito e transforme cliques em conversas reais no WhatsApp.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-4">
          <Button asChild variant="hero" size="lg" className="text-base sm:text-lg h-12 sm:h-14 px-8">
            <Link to="/login">
              Criar meu Link Grátis
              <ArrowRight className="w-5 h-5" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-base sm:text-lg h-12 sm:h-14 px-8">
            <a href="#como-funciona">
              Ver como funciona
            </a>
          </Button>
        </div>

        <p className="text-sm text-muted-foreground mb-16">
          Sem cartão de crédito. Leva menos de 1 minuto.
        </p>

        <div className="mt-16 p-8 bg-card rounded-2xl border border-primary/20 shadow-glow backdrop-blur-sm">
          <p className="text-sm text-muted-foreground mb-4">Exemplo de link:</p>
          <div className="bg-background/80 rounded-lg p-4 font-mono text-primary text-base md:text-lg font-semibold">
            imobizap.app/seu-nome
          </div>
        </div>
      </div>
    </section>
  );
};
