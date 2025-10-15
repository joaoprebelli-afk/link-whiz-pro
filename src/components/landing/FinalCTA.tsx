import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export const FinalCTA = () => {
  return (
    <section className="py-20 px-4">
      <div className="container mx-auto max-w-4xl">
        <div className="bg-gradient-hero p-6 sm:p-12 rounded-2xl border border-primary/20 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-4">
            Pronto para receber mais leads?
          </h2>
          <p className="text-base sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Junte-se aos corretores que usam a tecnologia para transformar curiosos em clientes. Comece em menos de 1 minuto.
          </p>
          
          <Button asChild variant="hero" size="lg" className="w-full sm:w-auto text-sm sm:text-base px-6 sm:px-8">
            <Link to="/login" className="flex items-center justify-center">
              Começar Agora - É Grátis
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 ml-2" />
            </Link>
          </Button>

          <p className="text-sm text-muted-foreground mt-6">
            Sem cartão de crédito. Sem truques. Comece em menos de 1 minuto.
          </p>
        </div>
      </div>
    </section>
  );
};
