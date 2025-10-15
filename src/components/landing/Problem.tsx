import { X } from "lucide-react";

export const Problem = () => {
  const problems = [
    {
      title: "A Barreira do 'Salvar Contato'",
      subtitle: "Seu cliente precisa abrir a agenda, digitar 11 números, salvar... nesse caminho, você já perdeu o lead."
    },
    {
      title: "O Esforço que Ninguém Quer Fazer",
      subtitle: "Para o cliente, é um trabalho extra. Para você, é uma venda que esfria antes mesmo de começar."
    },
    {
      title: "Ninguém Salva Mais Números",
      subtitle: "Se não for um clique direto para o WhatsApp, o cliente simplesmente desiste."
    },
    {
      title: "Conversa sem Contexto",
      subtitle: "O lead finalmente te chama com um 'Oi', e você não tem ideia de qual anúncio ou imóvel ele veio."
    }
  ];

  return (
    <section className="py-20 px-4">
      <div className="container mx-auto max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl mb-4">Você está perdendo clientes</h2>
          <p className="text-xl text-muted-foreground">
            E nem percebe. Veja os problemas que todo corretor enfrenta:
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {problems.map((problem, index) => (
            <div 
              key={index}
              className="flex items-start gap-3 p-6 bg-card rounded-xl border border-destructive/30"
            >
              <X className="w-5 h-5 text-destructive flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold mb-2">{problem.title}</h3>
                <p className="text-sm text-muted-foreground">{problem.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
