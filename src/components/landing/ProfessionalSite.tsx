import { Globe, User, Home, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const ProfessionalSite = () => {
  const features = [
    {
      icon: User,
      title: "Bio completa",
      description: "Foto, nome, CRECI, cidade e área de atuação"
    },
    {
      icon: Home,
      title: "Tipos de imóveis",
      description: "Linha Econômica (MCMV), Luxo, Comercial, etc."
    },
    {
      icon: Globe,
      title: "Portfólio de imóveis",
      description: "Até 10 fotos, descrição e botão de contato"
    },
    {
      icon: MessageCircle,
      title: "Página de contato integrada",
      description: "WhatsApp + vCard"
    }
  ];

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-8 sm:mb-10 md:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-bold leading-tight px-2">
            Seu site profissional — em minutos.
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2">
            Mostre quem você é, seus imóveis e onde atua. Transforme seu link ImobiZap em um site completo, com portfólio e contato direto no WhatsApp.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 sm:gap-6 mb-8 sm:mb-10">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="flex gap-3 sm:gap-4 p-4 sm:p-6 bg-card/80 backdrop-blur-sm rounded-xl border border-primary/20 hover:border-primary/40 transition-all"
              >
                <div className="flex-shrink-0">
                  <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/10">
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold mb-1">{feature.title}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <Button asChild size="lg" className="h-10 sm:h-12 text-sm sm:text-base px-4 sm:px-6 w-full sm:w-auto">
            <Link to="/login">
              Ver um exemplo de site de corretor →
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};
