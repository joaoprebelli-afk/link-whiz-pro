import { Check, X } from "lucide-react";

export const WhyImobiZap = () => {
  const comparisons = [
    { traditional: "R$ 3.000 - 10.000", imobizap: "R$ 49/mês", highlight: true },
    { traditional: "15-30 dias para ficar pronto", imobizap: "Pronto em 5 minutos", highlight: false },
    { traditional: "Precisa contratar desenvolvedor", imobizap: "Você mesmo faz", highlight: false },
    { traditional: "Difícil atualizar imóveis", imobizap: "Atualização instantânea", highlight: false },
    { traditional: "Sem CRM de leads", imobizap: "CRM incluso", highlight: false },
    { traditional: "Sem analytics", imobizap: "Métricas em tempo real", highlight: false },
    { traditional: "Manutenção cara", imobizap: "Suporte incluso", highlight: false },
  ];

  return (
    <section className="py-20 px-4 bg-card/50">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold leading-tight px-2">
            Por que pagar R$ 3.000+ em um site...{" "}
            <span className="text-primary">quando você pode ter tudo isso por R$ 49/mês?</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            Comparação real entre contratar um desenvolvedor e usar o ImobiZap
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-4 text-left border-b border-border">
                  <span className="text-muted-foreground font-medium">Recurso</span>
                </th>
                <th className="p-4 text-center border-b border-border min-w-[150px]">
                  <div className="flex flex-col items-center gap-1">
                    <X className="w-6 h-6 text-destructive" />
                    <span className="font-semibold text-muted-foreground">Site Tradicional</span>
                  </div>
                </th>
                <th className="p-4 text-center border-b border-border min-w-[150px] bg-primary/5">
                  <div className="flex flex-col items-center gap-1">
                    <Check className="w-6 h-6 text-primary" />
                    <span className="font-semibold text-primary">ImobiZap</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((row, index) => (
                <tr key={index} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="p-4 text-sm text-muted-foreground">
                    {row.traditional.includes("R$") ? "Investimento" : 
                     row.traditional.includes("dias") ? "Tempo de criação" :
                     row.traditional.includes("desenvolvedor") ? "Quem faz" :
                     row.traditional.includes("atualizar") ? "Atualização" :
                     row.traditional.includes("CRM") ? "Gestão de leads" :
                     row.traditional.includes("analytics") ? "Métricas" : "Manutenção"}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`text-sm ${row.highlight ? 'font-bold text-destructive' : 'text-muted-foreground'}`}>
                      {row.traditional}
                    </span>
                  </td>
                  <td className="p-4 text-center bg-primary/5">
                    <span className={`text-sm ${row.highlight ? 'font-bold text-primary' : 'text-foreground'}`}>
                      {row.imobizap}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="text-center mt-8">
          <p className="text-sm text-muted-foreground">
            💡 Economize <span className="font-semibold text-primary">R$ 2.951</span> logo no primeiro mês
          </p>
        </div>
      </div>
    </section>
  );
};
