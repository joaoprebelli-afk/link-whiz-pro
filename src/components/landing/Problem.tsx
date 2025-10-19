import { X } from "lucide-react";

export const Problem = () => {
  const problems = [
    {
      title: "Quantos clientes você perde porque eles não salvam seu número?",
      subtitle: "A barreira do 'Salvar Contato' mata leads antes mesmo de começar."
    },
    {
      title: "O cliente precisa digitar, salvar e te procurar…",
      subtitle: "E você perde o lead antes mesmo de começar. É muito esforço para quem só quer informação rápida."
    },
    {
      title: "Sabe qual anúncio está trazendo mais contatos?",
      subtitle: "Se não for um clique direto para o WhatsApp, o cliente simplesmente desiste."
    },
    {
      title: "Sem contexto, sem conversão",
      subtitle: "O cliente te chama com um 'Oi' e some. Você não sabe de onde ele veio nem o que procura."
    }
  ];

  return (
    <section className="py-20 px-4 bg-card/30">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-12 px-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            Você está perdendo clientes
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            E nem percebe. Veja os problemas que todo corretor enfrenta:
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {problems.map((problem, index) => (
            <div 
              key={index}
              className="flex items-start gap-4 p-6 bg-card rounded-xl border border-destructive/30 hover:border-destructive/50 transition-colors"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <X className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <h3 className="font-semibold mb-2 text-foreground leading-snug">{problem.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{problem.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
