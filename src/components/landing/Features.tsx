import { QrCode, BarChart3, Zap, Shield } from "lucide-react";

export const Features = () => {
  const features = [
    {
      icon: QrCode,
      title: "QR Code Grátis",
      description: "Gere QR codes para seus links e use em placas, panfletos e materiais impressos"
    },
    {
      icon: BarChart3,
      title: "Link Profissional e Ilimitado",
      description: "Seu link principal (/seu-nome) é seu para sempre, sem limite de cliques ou conversas."
    },
    {
      icon: Zap,
      title: "Redirecionamento Instantâneo",
      description: "Seus clientes vão direto para o WhatsApp sem delays ou páginas intermediárias"
    },
    {
      icon: Shield,
      title: "100% Seguro",
      description: "Seus dados e de seus clientes estão protegidos com a melhor tecnologia"
    }
  ];

  return (
    <section className="py-20 px-4 bg-card">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl mb-4">Tudo que você precisa para começar</h2>
          <p className="text-xl text-muted-foreground">
            Tudo que você precisa para converter mais
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="flex gap-4 p-6 bg-background rounded-xl border border-border"
              >
                <div className="flex-shrink-0">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
