import { Bot, Send, Link2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const ComingSoon = () => {
  const features = [
    {
      icon: Bot,
      title: "Chatbot Qualificador de Leads",
      description: "Um robô inteligente fará as primeiras perguntas (orçamento, tipo de imóvel, localização) antes mesmo de falar com você."
    },
    {
      icon: Send,
      title: "Disparo de Campanhas em Massa",
      description: "Lançamento novo? Envie para centenas de contatos da sua lista com apenas um clique."
    },
    {
      icon: Link2,
      title: "Integração com Portais",
      description: "Links do ImobiZap gerados automaticamente para todos os seus anúncios em ZAP, Viva Real e OLX."
    }
  ];

  return (
    <section className="py-20 px-4 bg-gradient-hero">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Em Desenvolvimento</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            Em breve: Sua máquina de vendas pessoal
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Estamos preparando recursos avançados para multiplicar seus resultados
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="text-center p-8 bg-card/50 backdrop-blur-sm rounded-xl border border-border/50 hover:border-primary/30 transition-all"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
                  <Icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <Button asChild size="lg" variant="outline">
            <Link to="/login">
              Cadastre-se grátis e seja o primeiro a testar
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};
