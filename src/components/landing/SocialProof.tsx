import { Quote, Star } from "lucide-react";

export const SocialProof = () => {
  const testimonials = [
    {
      name: "Lucas Pereira",
      location: "São Paulo, SP",
      text: "Em 3 dias usando o ImobiZap, comecei a receber mensagens de interessados direto no WhatsApp. Meu volume de leads triplicou!",
      rating: 5
    },
    {
      name: "Patrícia Gomes",
      location: "Rio de Janeiro, RJ",
      text: "Meu link virou minha identidade profissional. Coloco em tudo: placa, Instagram, panfletos. É muito mais fácil que dar meu número.",
      rating: 5
    },
    {
      name: "Roberto Silva",
      location: "Belo Horizonte, MG",
      text: "Finalmente consigo saber de onde vêm meus clientes. O painel de métricas mudou a forma como trabalho. Recomendo demais!",
      rating: 5
    }
  ];

  return (
    <section className="py-20 px-4 bg-card/30">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            Mais de 150 corretores já confiam na ImobiZap
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground">
            Veja o que nossos usuários estão dizendo
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div 
              key={index}
              className="relative p-8 bg-card rounded-2xl border border-border hover:border-primary/30 transition-all"
            >
              <Quote className="w-10 h-10 text-primary/20 mb-4" />
              
              <div className="flex gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-primary text-primary" />
                ))}
              </div>

              <p className="text-muted-foreground mb-6 leading-relaxed">
                "{testimonial.text}"
              </p>

              <div className="pt-4 border-t border-border">
                <p className="font-semibold">{testimonial.name}</p>
                <p className="text-sm text-muted-foreground">{testimonial.location}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center px-4">
          <div className="inline-flex flex-col sm:flex-row items-center gap-4 sm:gap-6 md:gap-8 px-4 sm:px-6 md:px-8 py-4 bg-gradient-hero rounded-2xl border border-primary/20 max-w-full">
            <div className="flex-shrink-0">
              <div className="text-2xl sm:text-3xl font-bold text-primary">150+</div>
              <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Corretores ativos</div>
            </div>
            <div className="w-full sm:w-px h-px sm:h-12 bg-border" />
            <div className="flex-shrink-0">
              <div className="text-2xl sm:text-3xl font-bold text-primary">10k+</div>
              <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Leads gerados</div>
            </div>
            <div className="w-full sm:w-px h-px sm:h-12 bg-border" />
            <div className="flex-shrink-0">
              <div className="text-2xl sm:text-3xl font-bold text-primary">98%</div>
              <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Satisfação</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
