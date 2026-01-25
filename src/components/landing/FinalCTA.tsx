import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export const FinalCTA = () => {
  return (
    <section className="py-20 px-4 bg-gradient-to-b from-background to-card">
      <div className="container mx-auto max-w-5xl px-4">
        <div className="relative bg-gradient-to-br from-primary/10 to-accent/5 p-6 sm:p-8 md:p-12 lg:p-16 rounded-3xl border border-primary/30 shadow-glow text-center overflow-hidden max-w-full">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -z-10" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl -z-10" />
          
          <div className="relative">
            <h2 className="text-2xl sm:text-3xl md:text-4xl mb-4 sm:mb-6 font-bold leading-tight px-2">
              Pronto para ter seu site profissional?
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-6 sm:mb-10 max-w-3xl mx-auto leading-relaxed px-2">
              Crie seu site completo com perfil, portfólio e CRM agora mesmo.
            </p>
            
            <Button asChild variant="hero" size="lg" className="h-10 sm:h-12 text-sm sm:text-base px-4 sm:px-8 mb-3 sm:mb-4 w-full sm:w-auto">
              <Link to="/login" className="flex items-center justify-center gap-2">
                <span>Criar Meu Site Grátis</span>
                <ArrowRight className="w-4 h-4 flex-shrink-0" />
                <ArrowRight className="w-4 h-4 flex-shrink-0" />
              </Link>
            </Button>

            <p className="text-xs sm:text-sm text-muted-foreground px-2">
              Sem truques. Sem cartão. Em menos de 1 minuto.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
