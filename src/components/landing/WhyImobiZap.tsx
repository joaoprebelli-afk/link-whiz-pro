import { Check, X, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

const traditionalItems = [
  "R$ 3.000 - 10.000",
  "15-30 dias para ficar pronto",
  "Precisa contratar desenvolvedor",
  "Difícil de atualizar imóveis",
  "Sem CRM de leads",
];

const imobizapItems = [
  "R$ 49/mês",
  "Fica pronto em 5 minutos",
  "Você mesmo atualiza quando quiser",
  "Vendeu o imóvel? Tira do site na hora",
  "Leads organizados + WhatsApp automático",
];

const comparisonRows = [
  { label: "Investimento", traditional: "R$ 3.000 - 10.000", imobizap: "R$ 49/mês", highlight: true },
  { label: "Tempo de criação", traditional: "15-30 dias para ficar pronto", imobizap: "Fica pronto em 5 minutos", highlight: false },
  { label: "Quem faz", traditional: "Precisa contratar desenvolvedor", imobizap: "Você mesmo atualiza quando quiser", highlight: false },
  { label: "Atualização", traditional: "Difícil atualizar imóveis", imobizap: "Vendeu o imóvel? Tira do site na hora", highlight: false },
  { label: "Gestão de leads", traditional: "Sem CRM de leads", imobizap: "Leads organizados + WhatsApp automático", highlight: false },
  { label: "Métricas", traditional: "Sem analytics", imobizap: "Métricas em tempo real", highlight: false },
  { label: "Manutenção", traditional: "Manutenção cara", imobizap: "Suporte incluso", highlight: false },
];

const MobileCards = () => (
  <div className="flex flex-col gap-4">
    <div className="rounded-xl border-2 border-destructive/30 bg-destructive/5 p-5">
      <div className="flex items-center gap-2 mb-4">
        <X className="w-6 h-6 text-destructive" />
        <span className="font-bold text-lg text-destructive">Site Tradicional</span>
      </div>
      <ul className="space-y-3">
        {traditionalItems.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-muted-foreground text-base">
            <X className="w-4 h-4 text-destructive mt-1 shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    </div>

    <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Check className="w-6 h-6 text-primary" />
        <span className="font-bold text-lg text-primary">ImobiZap</span>
      </div>
      <ul className="space-y-3">
        {imobizapItems.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-foreground text-base">
            <Check className="w-4 h-4 text-primary mt-1 shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const DesktopTable = () => (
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
        {comparisonRows.map((row, index) => (
          <tr key={index} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
            <td className="p-4 text-sm text-muted-foreground">{row.label}</td>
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
);

export const WhyImobiZap = () => {
  const isMobile = useIsMobile();

  return (
    <section className="py-8 md:py-20 px-4 bg-card/50">
      <div className="container mx-auto max-w-5xl">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-4 font-bold leading-tight px-2">
            Quanto você já gastou com site{" "}
            <span className="text-primary">que ninguém atualiza?</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            Veja a diferença:
          </p>
        </div>

        {isMobile ? <MobileCards /> : <DesktopTable />}

        <div className="text-center mt-6 md:mt-8 space-y-4">
          <p className="text-sm text-muted-foreground">
            💡 Invista onde faz diferença: <span className="font-semibold text-primary">na sua imagem profissional</span>
          </p>
          <Button asChild variant="hero" size="lg" className="h-12 px-8 w-full sm:w-auto min-h-[44px]">
            <Link to="/login" className="flex items-center justify-center gap-2">
              <span>Começar meu teste grátis</span>
              <ArrowRight className="w-5 h-5 flex-shrink-0" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};
