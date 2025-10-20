import { Quote, Star, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const SocialProof = () => {
  const testimonials = [
    {
      name: "Lucas Pereira",
      location: "São Paulo, SP",
      text: "Em 3 dias usando o ImobiZap, comecei a receber mensagens de interessados direto no WhatsApp. É muito bom ver uma ferramenta feita por corretores, para corretores.",
      rating: 5
    },
    {
      name: "Patrícia Gomes",
      location: "Rio de Janeiro, RJ",
      text: "Minha bio agora parece um mini site profissional. O QR Code nos panfletos me trouxe leads reais — e estou acompanhando tudo pelo painel Beta.",
      rating: 5
    },
    {
      name: "Roberto Silva",
      location: "Belo Horizonte, MG",
      text: "Ver minhas métricas e saber de onde vêm meus contatos mudou meu trabalho. Ansioso pra testar as novas funções de chatbot!",
      rating: 5
    }
  ];

  return (
    <section className="py-20 px-4 bg-card/30">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            🚀 Lançamento Beta: O ImobiZap está evoluindo junto com os corretores.
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
            Mais de 150 corretores já estão testando o ImobiZap Beta — e ajudando a moldar a próxima geração de automação imobiliária.
            <br className="hidden sm:block" />
            Tudo o que lançamos é inspirado no feedback real de quem vive o mercado todos os dias.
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
              <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Corretores ativos no Beta</div>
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

        {/* Nova seção colaborativa */}
        <div className="mt-16 max-w-3xl mx-auto">
          <div className="relative p-8 sm:p-10 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent rounded-2xl border border-primary/30 backdrop-blur-sm overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10" />
            
            <div className="text-center space-y-4">
              <h3 className="text-2xl sm:text-3xl font-bold">
                🧠 Sua opinião ajuda a construir o futuro do ImobiZap 🧩
              </h3>
              
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                O ImobiZap está em constante evolução. Cada feedback enviado pelos nossos usuários Beta ajuda a aprimorar o produto e definir as próximas funcionalidades.
              </p>
              
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                💬 Compartilhe o que achou, o que podemos melhorar e o que está faltando — juntos, estamos criando a ferramenta que todo corretor vai usar.
              </p>

              <div className="pt-4">
                <Button asChild variant="default" size="lg" className="text-base h-12 px-8">
                  <Link to="/app" className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    🟩 Deixar meu feedback Beta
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
