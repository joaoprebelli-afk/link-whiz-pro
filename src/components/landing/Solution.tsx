import { CheckCircle2, Sparkles } from "lucide-react";

export const Solution = () => {
  const benefits = [
    {
      title: "Link curto e profissional que transmite confiança",
      highlight: false
    },
    {
      title: "Cliente vai direto pro seu WhatsApp com 1 clique",
      highlight: false
    },
    {
      title: "Mensagem pré-configurada com contexto do imóvel",
      highlight: true
    },
    {
      title: "Funciona em placas, panfletos e redes sociais",
      highlight: false
    }
  ];

  return (
    <section className="py-20 px-4 bg-gradient-hero relative overflow-hidden">
      <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
      
      <div className="container mx-auto max-w-5xl relative">
        <div className="text-center mb-12 px-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            A solução é simples
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Um link. Infinitas conversas. Mais vendas.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {benefits.map((benefit, index) => (
            <div 
              key={index}
              className={`flex items-start gap-4 p-6 bg-card rounded-xl border transition-all ${
                benefit.highlight 
                  ? 'border-primary shadow-glow' 
                  : 'border-primary/30 hover:border-primary/50'
              }`}
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-foreground leading-relaxed">
                  {benefit.title}
                </p>
                {benefit.highlight && (
                  <div className="flex items-center gap-2 mt-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="text-xs text-primary font-semibold">Exclusivo da ImobiZap</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
