import { Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const PricingComparison = () => {
  const plans = [
    {
      name: "Starter",
      price: "R$ 49",
      period: "/mês",
      description: "Bio profissional + leads",
      highlight: false,
      badge: "Essencial",
      features: [
        { text: "Bio profissional completa", included: true },
        { text: "Link + QR Code personalizado", included: true },
        { text: "Métricas básicas", included: true },
        { text: "Painel de leads", included: true }
      ],
      cta: "Começar",
      link: "/planos"
    },
    {
      name: "Pro",
      price: "R$ 99",
      period: "/mês",
      description: "Site completo + CRM",
      highlight: true,
      badge: "Recomendado",
      features: [
        { text: "Tudo do Starter +", included: true },
        { text: "Site com até 5 imóveis", included: true },
        { text: "Dashboard CRM completo", included: true },
        { text: "Métricas detalhadas", included: true }
      ],
      cta: "Assinar Pro",
      link: "/planos"
    },
    {
      name: "Master",
      price: "R$ 199",
      period: "/mês",
      description: "Escale seus resultados",
      highlight: false,
      badge: "Premium",
      features: [
        { text: "Tudo do Pro +", included: true },
        { text: "Imóveis ilimitados", included: true },
        { text: "Domínio próprio", included: true },
        { text: "Equipe até 3 usuários", included: true }
      ],
      cta: "Assinar Master",
      link: "/planos"
    }
  ];

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4">
      <div className="container mx-auto max-w-7xl">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-bold leading-tight px-2">
            Escolha o plano ideal
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-4 sm:mb-6 px-2">
            Da bio ao site completo — evolua conforme cresce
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

        <div className="text-center mt-8 sm:mt-12">
          <Button asChild variant="outline" size="lg" className="mb-4">
            <Link to="/planos">
              Ver todos os planos e detalhes →
            </Link>
          </Button>
          <p className="text-xs sm:text-sm text-muted-foreground">
            30 dias de garantia • Cancele quando quiser
          </p>
        </div>
      </div>
    </section>
  );
};
