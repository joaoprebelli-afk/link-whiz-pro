import { QrCode, Link2Icon, Zap, Shield, CheckCircle2 } from "lucide-react";

export const Features = () => {
  const features = [
    {
      icon: QrCode,
      title: "QR Code grátis para panfletos e anúncios",
      description: "Gere QR codes ilimitados para usar em placas, panfletos e materiais impressos"
    },
    {
      icon: Link2Icon,
      title: "Link profissional e ilimitado",
      description: "Seu link principal (/seu-nome) é seu para sempre, sem limite de cliques ou redirecionamentos"
    },
    {
      icon: Zap,
      title: "Redirecionamento instantâneo",
      description: "Seus clientes vão direto para o WhatsApp sem delays, páginas intermediárias ou carregamento"
    },
    {
      icon: Shield,
      title: "100% seguro e confiável",
      description: "Tecnologia profissional que protege seus dados e garante disponibilidade 24/7"
    }
  ];

  return (
    <section className="py-20 px-4 bg-card/50">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Plano Gratuito</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            Tudo isso, incluso no seu plano gratuito
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Comece agora sem pagar nada. Sem truques, sem taxas escondidas.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="flex gap-4 p-6 bg-card rounded-xl border border-border hover:border-primary/30 transition-all hover:shadow-glow group"
              >
                <div className="flex-shrink-0">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
