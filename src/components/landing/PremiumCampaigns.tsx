import { Megaphone, Target, TrendingUp, Award } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const PremiumCampaigns = () => {
  const features = [
    {
      icon: Megaphone,
      title: "Campanhas hospedadas no imobizap.app",
      description: "Credibilidade e rastreamento profissional"
    },
    {
      icon: Target,
      title: "Fee fixa mensal, sem comissão",
      description: "Você paga apenas pela gestão, não pelos resultados"
    },
    {
      icon: TrendingUp,
      title: "Leads diretos e qualificados",
      description: "Interessados chegam prontos para conversar"
    },
    {
      icon: Award,
      title: "Métricas no painel do corretor",
      description: "Acompanhe tudo em tempo real"
    }
  ];

  return (
    <section className="py-20 px-4 bg-gradient-to-b from-background to-card/30">
      <div className="container mx-auto max-w-6xl">
        <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-3xl border border-primary/20 p-6 sm:p-8 md:p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -z-10" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl -z-10" />
          
          <div className="relative">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground mb-6 font-semibold text-sm">
                ⚡ Premium
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold px-2">
                Quer leads prontos?<br className="hidden sm:block" />
                <span className="sm:hidden"> </span>A gente faz suas campanhas
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed px-2">
                Escolha o imóvel e nós rodamos anúncios no Facebook e Instagram com o seu link ImobiZap. 
                Os leads chegam direto no seu WhatsApp — sem depender do seu perfil pessoal.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 mb-12">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div 
                    key={index}
                    className="flex gap-4 p-6 bg-card/80 backdrop-blur-sm rounded-xl border border-primary/20"
                  >
                    <div className="flex-shrink-0">
                      <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
                        <Icon className="w-6 h-6 text-primary" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-semibold mb-1">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center">
              <p className="text-xs sm:text-sm text-muted-foreground mb-6">
                Disponível apenas para assinantes dos planos <span className="text-primary font-semibold">Pro</span> e <span className="text-primary font-semibold">Master</span>
              </p>
              <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm sm:text-base px-4 sm:px-6 h-12 sm:h-14 w-full sm:w-auto">
                <Link to="/planos" className="whitespace-normal leading-tight">
                  Quero minha campanha personalizada
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
