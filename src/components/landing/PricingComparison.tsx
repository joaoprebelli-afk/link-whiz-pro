import { Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const PricingComparison = () => {
  const plans = [
    {
      name: "Beta – Corretor Autônomo",
      price: "R$ 49",
      period: "/mês",
      description: "Bio profissional + leads",
      highlight: true,
      badge: "✅ Beta ativo",
      active: true,
      features: [
        { text: "Bio profissional completa", included: true },
        { text: "Link + QR Code personalizado", included: true },
        { text: "Métricas básicas (7 dias)", included: true },
        { text: "Até 250 leads manuais", included: true }
      ],
      cta: "Entrar no Beta",
      link: "/login"
    },
    {
      name: "Corretor Profissional",
      price: "R$ 99",
      period: "/mês",
      description: "Site completo + CRM",
      highlight: false,
      badge: "⏳ Em breve",
      active: false,
      features: [
        { text: "Tudo do Corretor Autônomo +", included: true },
        { text: "Até 10 imóveis (5 patrocinados)", included: true },
        { text: "Leads automáticos via ZAPI", included: true },
        { text: "Métricas avançadas (30 dias)", included: true }
      ],
      cta: "Em desenvolvimento",
      link: "/planos"
    },
    {
      name: "Corretor Premium",
      price: "R$ 199",
      period: "/mês",
      description: "Escale seus resultados",
      highlight: false,
      badge: "⏳ Em breve",
      active: false,
      features: [
        { text: "Tudo do Corretor Profissional +", included: true },
        { text: "Até 30 imóveis (10 patrocinados)", included: true },
        { text: "IA Agentic avançada", included: true },
        { text: "Consultor dedicado", included: true }
      ],
      cta: "Em desenvolvimento",
      link: "/planos"
    }
  ];

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4">
      <div className="container mx-auto max-w-7xl">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-bold leading-tight px-2">
            🧪 Acesso antecipado ao ImobiZap
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-4 sm:mb-6 px-2">
            Um plano disponível agora para corretores que querem sair na frente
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

              {plan.active ? (
                <Button asChild variant="default" className="w-full mb-2">
                  <Link to={plan.link}>{plan.cta}</Link>
                </Button>
              ) : (
                <Button disabled variant="secondary" className="w-full mb-6 opacity-50 cursor-not-allowed">
                  {plan.cta}
                </Button>
              )}
              {plan.active && (
                <p className="text-xs text-muted-foreground text-center mb-4">
                  Plano disponível durante o beta
                </p>
              )}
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
