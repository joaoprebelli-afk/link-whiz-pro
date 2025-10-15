import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export const Hero = () => {
  return (
    <section className="pt-32 pb-20 px-4">
      <div className="container mx-auto max-w-5xl text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm text-primary">100% Grátis para começar</span>
        </div>
        
        <h1 className="text-5xl md:text-6xl lg:text-7xl mb-6 bg-gradient-hero bg-clip-text">
          Transforme Visitas em <span className="text-primary">Conversas no WhatsApp</span>
        </h1>
        
        <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
          Crie links personalizados que levam seus clientes direto para o WhatsApp. 
          Aumente suas vendas com a ferramenta mais simples para corretores.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild variant="hero" size="lg">
            <Link to="/app">
              Criar meu Link Grátis
              <ArrowRight className="w-5 h-5" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href="#como-funciona">
              Ver como funciona
            </a>
          </Button>
        </div>

        <div className="mt-16 p-8 bg-card rounded-2xl border border-border shadow-glow">
          <p className="text-sm text-muted-foreground mb-4">Exemplo de link:</p>
          <div className="bg-background rounded-lg p-4 font-mono text-primary text-sm md:text-base">
            imobizap.com/seu-nome
          </div>
        </div>
      </div>
    </section>
  );
};
