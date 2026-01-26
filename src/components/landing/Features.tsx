import { 
  UserCircle, 
  Home, 
  Users, 
  Star, 
  BarChart3, 
  QrCode, 
  MessageSquare,
  Palette,
  CheckCircle2
} from "lucide-react";

export const Features = () => {
  const features = [
    {
      icon: UserCircle,
      title: "Perfil Profissional",
      description: "Foto, bio com IA, CRECI, headline e áreas de atuação"
    },
    {
      icon: Home,
      title: "Portfólio de Imóveis",
      description: "Até 8 imóveis ativos com páginas próprias e até 10 fotos cada"
    },
    {
      icon: Users,
      title: "Captura de Leads",
      description: "Visitantes viram leads automáticos no seu CRM"
    },
    {
      icon: Star,
      title: "Sistema de Avaliações",
      description: "Colete e exiba avaliações de clientes satisfeitos"
    },
    {
      icon: BarChart3,
      title: "Analytics Completo",
      description: "Visualizações, cliques, leads e conversões em tempo real"
    },
    {
      icon: QrCode,
      title: "QR Code Profissional",
      description: "Para panfletos, placas e materiais impressos"
    },
    {
      icon: MessageSquare,
      title: "Integração WhatsApp",
      description: "Leads chegam direto no seu WhatsApp com contexto"
    },
    {
      icon: Palette,
      title: "Design Profissional",
      description: "Visual moderno e responsivo, sem marca d'água"
    }
  ];

  return (
    <section className="py-20 px-4 bg-card/50">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <CheckCircle2 className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Tudo incluso no plano</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold">
            📦 Seu site inclui tudo isso
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Sem extras escondidos. Sem taxas adicionais.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="p-6 bg-card rounded-xl border border-border hover:border-primary/30 transition-all hover:shadow-glow group text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors mb-4">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
