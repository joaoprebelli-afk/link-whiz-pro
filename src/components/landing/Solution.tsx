import { CheckCircle2 } from "lucide-react";

export const Solution = () => {
  const benefits = [
    "Link curto e profissional que transmite confiança",
    "Cliente entra direto no WhatsApp com apenas 1 clique",
    "Mensagem pré-configurada para iniciar a conversa",
    "Funciona em Todo Lugar: Perfeito para placas de 'Vende-se', cartões de visita, anúncios online e posts em redes sociais."
  ];

  return (
    <section className="py-20 px-4 bg-gradient-hero">
      <div className="container mx-auto max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl mb-4">A solução é simples</h2>
          <p className="text-xl text-muted-foreground">
            Um link. Infinitas conversas. Mais vendas.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {benefits.map((benefit, index) => (
            <div 
              key={index}
              className="flex items-start gap-3 p-6 bg-card rounded-xl border border-primary/30"
            >
              <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
              <p className="text-foreground">{benefit}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
