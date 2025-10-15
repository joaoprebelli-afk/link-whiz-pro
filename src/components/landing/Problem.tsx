import { X } from "lucide-react";

export const Problem = () => {
  const problems = [
    "Clientes interessados não sabem como entrar em contato",
    "Links longos e complicados afastam potenciais compradores",
    "Perda de leads por falta de um canal direto de comunicação",
    "Dificuldade em rastrear de onde vêm seus contatos"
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
              <p className="text-muted-foreground">{problem}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
