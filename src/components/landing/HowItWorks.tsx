import { UserCircle, Home, Share2, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export const HowItWorks = () => {
  const steps = [
    {
      icon: UserCircle,
      number: "1",
      title: "Configure seu perfil",
      description: "Foto, bio com IA, CRECI, áreas de atuação e redes sociais",
      time: "2 minutos"
    },
    {
      icon: Home,
      number: "2",
      title: "Adicione seus imóveis",
      description: "Fotos, descrição, preço, localização. Cada imóvel vira uma página própria",
      time: "3 min por imóvel"
    },
    {
      icon: Share2,
      number: "3",
      title: "Compartilhe seu site",
      description: "Instagram, Facebook, cartão de visita, QR Code. Leads chegam no WhatsApp automaticamente",
      time: "Instantâneo"
    }
  ];

  return (
    <section id="como-funciona" className="py-20 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            🚀 Do zero ao site profissional em 3 passos
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground">
            Sem código. Sem complicação. Pronto para usar.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div 
                key={index}
                className="relative text-center p-8 bg-card rounded-2xl border border-border hover:border-primary/50 transition-all hover:shadow-glow group"
              >
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  {step.number}
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6 group-hover:scale-110 transition-transform">
                  <Icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">{step.description}</p>
                <div className="inline-flex items-center gap-1 text-sm text-primary font-medium">
                  <Clock className="w-4 h-4" />
                  <span>{step.time}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <Button asChild variant="outline" size="lg">
            <a 
              href="https://imobizap.app/joao-prebelli" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              Ver site de exemplo →
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
};
