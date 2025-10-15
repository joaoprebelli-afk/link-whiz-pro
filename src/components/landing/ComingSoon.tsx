import { Bot, Send, Link2 } from "lucide-react";

export const ComingSoon = () => {
  const features = [
    {
      icon: Bot,
      title: "Chatbot Qualificador de Leads",
      description: "Um robô inteligente fará as primeiras perguntas para o seu lead (orçamento, tipo de imóvel, localização) antes mesmo de ele falar com você."
    },
    {
      icon: Send,
      title: "Disparo de Campanhas em Massa",
      description: "Tem um lançamento ou um imóvel novo? Envie a novidade para centenas de contatos da sua lista de leads com apenas um clique."
    },
    {
      icon: Link2,
      title: "Integração com Portais",
      description: "Gere links do ImobiZap automaticamente para todos os seus anúncios em portais como ZAP Imóveis e Viva Real."
    }
  ];

  return (
    <section className="py-20 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl mb-4">Em Breve: Sua Máquina de Vendas Pessoal</h2>
          <p className="text-xl text-muted-foreground">
            Estamos preparando recursos avançados para multiplicar seus resultados
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="text-center p-6 bg-card/50 rounded-xl border border-border/50"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
                  <Icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
