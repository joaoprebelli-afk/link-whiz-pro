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
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-6 font-bold leading-tight px-2">
              Pronto para receber mais leads?
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-10 max-w-3xl mx-auto leading-relaxed px-2">
              Crie seu link gratuito e transforme curiosos em clientes. Comece em menos de 1 minuto.
            </p>
            
            <Button asChild variant="hero" size="lg" className="h-12 sm:h-14 text-sm sm:text-base md:text-lg px-6 sm:px-10 mb-4 w-full sm:w-auto">
              <Link to="/login" className="flex items-center justify-center gap-2">
                <span className="whitespace-nowrap">Começar Agora — É Grátis</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
              </Link>
            </Button>

            <p className="text-sm text-muted-foreground">
              Sem truques. Sem cartão. Em menos de 1 minuto.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
