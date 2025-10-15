import { Link2, MessageSquare, TrendingUp } from "lucide-react";

export const HowItWorks = () => {
  const steps = [
    {
      icon: Link2,
      title: "1. Crie seu link",
      description: "Em menos de 1 minuto, configure seu link personalizado com seu nome"
    },
    {
      icon: MessageSquare,
      title: "2. Compartilhe",
      description: "Coloque o link em anúncios, redes sociais, cartão de visita, etc"
    },
    {
      icon: TrendingUp,
      title: "3. Receba contatos",
      description: "Clientes chegam direto no seu WhatsApp prontos para conversar"
    }
  ];

  return (
    <section id="como-funciona" className="py-20 px-4">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl mb-4">Como funciona</h2>
          <p className="text-xl text-muted-foreground">
            Simples. Rápido. Eficiente.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div 
                key={index}
                className="text-center p-8 bg-card rounded-2xl border border-border hover:border-primary/50 transition-colors"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
                  <Icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl mb-3">{step.title}</h3>
                <p className="text-muted-foreground">{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
