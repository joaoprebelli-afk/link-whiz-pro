import { Link2, MessageSquare, TrendingUp } from "lucide-react";

export const HowItWorks = () => {
  const steps = [
    {
      icon: Link2,
      number: "1",
      title: "Crie seu link personalizado",
      description: "Em menos de 1 minuto, você tem seu link profissional pronto para usar"
    },
    {
      icon: MessageSquare,
      number: "2",
      title: "Compartilhe onde quiser",
      description: "Use em anúncios, redes sociais, placas, panfletos ou cartões de visita"
    },
    {
      icon: TrendingUp,
      number: "3",
      title: "Receba contatos direto no WhatsApp",
      description: "Clientes qualificados chegam prontos para conversar sobre seus imóveis"
    }
  ];

  return (
    <section id="como-funciona" className="py-20 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">Como funciona</h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground">
            Simples. Rápido. Eficiente.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div 
                key={index}
                className="relative text-center p-8 bg-card rounded-2xl border border-border hover:border-primary/50 transition-all hover:shadow-glow group"
              >
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  {step.number}
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6 group-hover:scale-110 transition-transform">
                  <Icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
