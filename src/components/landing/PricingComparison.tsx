import { Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const PricingComparison = () => {
  const plans = [
    {
      name: "Starter",
      price: "Grátis",
      period: "para sempre",
      description: "Perfeito para começar",
      highlight: false,
      features: [
        { text: "Link personalizado principal", included: true },
        { text: "QR Code ilimitado", included: true },
        { text: "Redirecionamento instantâneo", included: true },
        { text: "Métricas básicas", included: true },
        { text: "Links adicionais ilimitados", included: false },
        { text: "Métricas avançadas por imóvel", included: false },
        { text: "Agendamentos automáticos", included: false }
      ],
      cta: "Começar Grátis",
      link: "/login"
    },
    {
      name: "Pro",
      price: "R$ 47",
      period: "/mês",
      description: "Para corretores profissionais",
      highlight: true,
      badge: "Mais Popular",
      features: [
        { text: "Tudo do Starter +", included: true },
        { text: "Links adicionais ilimitados", included: true },
        { text: "Métricas avançadas por imóvel", included: true },
        { text: "Tabela detalhada de performance", included: true },
        { text: "Acesso às campanhas premium", included: true },
        { text: "Suporte prioritário", included: true },
        { text: "Agendamentos automáticos", included: false }
      ],
      cta: "Assinar Pro",
      link: "/planos"
    },
    {
      name: "Master",
      price: "R$ 97",
      period: "/mês",
      description: "Para equipes e imobiliárias",
      highlight: false,
      badge: "Premium",
      features: [
        { text: "Tudo do Pro +", included: true },
        { text: "Agendamentos automáticos (em breve)", included: true },
        { text: "Chatbot qualificador (em breve)", included: true },
        { text: "Integração com portais (em breve)", included: true },
        { text: "Disparos em massa (em breve)", included: true },
        { text: "API para integração", included: true },
        { text: "Suporte dedicado", included: true }
      ],
      cta: "Assinar Master",
      link: "/planos"
    }
  ];

  return (
    <section className="py-20 px-4">
      <div className="container mx-auto max-w-7xl">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            Escolha o plano ideal para o seu crescimento
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground">
            Comece grátis e evolua conforme suas necessidades
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <div 
              key={index}
              className={`relative p-6 sm:p-8 rounded-2xl border transition-all ${
                plan.highlight
                  ? 'bg-gradient-hero border-primary shadow-glow sm:scale-105'
                  : 'bg-card border-border hover:border-primary/30'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-primary text-primary-foreground rounded-full text-xs font-semibold">
                  {plan.badge}
                </div>
              )}

              <div className="text-center mb-8">
                <h3 className="text-xl sm:text-2xl font-bold mb-2">{plan.name}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4">{plan.description}</p>
                <div className="mb-2">
                  <span className="text-3xl sm:text-4xl font-bold">{plan.price}</span>
                  {plan.period && <span className="text-sm sm:text-base text-muted-foreground ml-1">{plan.period}</span>}
                </div>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    {feature.included ? (
                      <Check className="w-4 sm:w-5 h-4 sm:h-5 text-primary flex-shrink-0 mt-0.5" />
                    ) : (
                      <X className="w-4 sm:w-5 h-4 sm:h-5 text-muted-foreground/30 flex-shrink-0 mt-0.5" />
                    )}
                    <span className={`text-sm sm:text-base ${feature.included ? "text-foreground" : "text-muted-foreground/50"}`}>
                      {feature.text}
                    </span>
                  </li>
                ))}
              </ul>

              <Button 
                asChild 
                variant={plan.highlight ? "default" : "outline"} 
                size="lg" 
                className="w-full"
              >
                <Link to={plan.link}>
                  {plan.cta}
                </Link>
              </Button>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-sm text-muted-foreground">
            Todos os planos incluem 30 dias de garantia. Cancele quando quiser, sem multas.
          </p>
        </div>
      </div>
    </section>
  );
};
