import { Quote, Star, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const SocialProof = () => {
  const testimonials = [
    {
      name: "João Almeida",
      location: "Corretor parceiro",
      text: "Em poucos minutos consegui criar meu link e já ver os cliques no painel. Simples e direto, do jeito que a gente precisa.",
      rating: 5
    },
    {
      name: "Ana Souza",
      location: "Corretor parceiro",
      text: "Gostei da bio e do visual. Tá ficando cada vez mais profissional. Tô animada pra testar as próximas funções!",
      rating: 5
    },
    {
      name: "Carlos Ribeiro",
      location: "Corretor parceiro",
      text: "O projeto ainda está em Beta, mas já dá pra sentir que foi feito por quem entende o trabalho do corretor.",
      rating: 5
    }
  ];

  return (
    <section className="py-20 px-4 bg-card/30">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            O ImobiZap foi feito ouvindo quem entende: o corretor
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
            Cada funcionalidade do ImobiZap foi pensada pra resolver problemas reais do dia a dia do corretor: como parecer mais profissional, como receber mais leads e como facilitar o contato com o cliente.
          </p>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed mt-4">
            Estamos em fase de lançamento e queremos ouvir você. Sua opinião define as próximas funcionalidades.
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
          <div className="inline-flex flex-col sm:flex-row items-center gap-3 sm:gap-4 px-4 sm:px-6 md:px-8 py-4 bg-gradient-hero rounded-2xl border border-primary/20 max-w-full">
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg">🧪</span>
              <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Versão Beta ativa</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-border" />
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg">💬</span>
              <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Feedbacks em tempo real</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-border" />
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg">⚙️</span>
              <span className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Evoluindo junto com os corretores</span>
            </div>
          </div>
        </div>

        <div className="mt-16 max-w-3xl mx-auto">
          <div className="relative p-8 sm:p-10 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent rounded-2xl border border-primary/30 backdrop-blur-sm overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10" />
            
            <div className="text-center space-y-4">
              <h3 className="text-2xl sm:text-3xl font-bold">
                Sua experiência ajuda a construir o ImobiZap
              </h3>
              
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                Cada sugestão de corretor que participa do lançamento vira melhoria real na plataforma. Estamos construindo isso junto com você.
              </p>

              <div className="pt-4">
                <Button asChild variant="default" size="lg" className="text-base h-12 px-8">
                  <Link to="/app" className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    Compartilhar minha sugestão
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
