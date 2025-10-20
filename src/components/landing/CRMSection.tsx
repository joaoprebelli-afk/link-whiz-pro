import { BarChart3, Filter, Bell, FileDown } from "lucide-react";

export const CRMSection = () => {
  const features = [
    {
      icon: BarChart3,
      title: "Painel com todos os leads",
      description: "Recebidos via link ou site"
    },
    {
      icon: Filter,
      title: "Filtros por imóvel, origem e status",
      description: "Organize da sua forma"
    },
    {
      icon: Bell,
      title: "Status automático",
      description: "Novo, Em contato, Agendado, Vendido, Perdido"
    },
    {
      icon: FileDown,
      title: "Exportação e integração",
      description: "CSV e campanhas futuras"
    }
  ];

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4 bg-gradient-to-b from-background to-card/30">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-8 sm:mb-10 md:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-bold leading-tight px-2">
            Seu painel, seus leads, seu controle.
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed px-2">
            Acompanhe todas as conversas, saiba de onde vem cada contato e nunca mais perca uma venda.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 sm:gap-6 mb-8 sm:mb-10">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div 
                key={index}
                className="flex gap-3 sm:gap-4 p-4 sm:p-6 bg-card rounded-xl border border-border hover:border-primary/30 transition-all"
              >
                <div className="flex-shrink-0">
                  <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-primary/10">
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold mb-1">{feature.title}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative bg-gradient-to-br from-primary/5 to-accent/5 p-4 sm:p-6 md:p-8 rounded-2xl border border-primary/20">
          <div className="text-center">
            <p className="text-xs sm:text-sm text-muted-foreground mb-2">
              Mockup do dashboard mostrando leads, origem e status
            </p>
            <div className="bg-background/80 rounded-lg p-4 sm:p-6 border border-primary/10">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between p-2 sm:p-3 bg-card rounded border-l-4 border-l-green-500">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold truncate">João Silva</p>
                    <p className="text-xs text-muted-foreground truncate">Origem: Instagram • Apt Centro</p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-green-500/20 text-green-500 rounded ml-2 whitespace-nowrap">Novo</span>
                </div>
                <div className="flex items-center justify-between p-2 sm:p-3 bg-card rounded border-l-4 border-l-blue-500">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold truncate">Maria Santos</p>
                    <p className="text-xs text-muted-foreground truncate">Origem: QR Code • Casa Jardins</p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-500 rounded ml-2 whitespace-nowrap">Em contato</span>
                </div>
                <div className="flex items-center justify-between p-2 sm:p-3 bg-card rounded border-l-4 border-l-yellow-500">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold truncate">Pedro Costa</p>
                    <p className="text-xs text-muted-foreground truncate">Origem: Link direto • Sala Comercial</p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-500 rounded ml-2 whitespace-nowrap">Agendado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
