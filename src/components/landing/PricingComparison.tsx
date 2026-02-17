import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const PricingComparison = () => {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    const fetchSlots = async () => {
      try {
        const { data, error } = await supabase.rpc("get_early_adopter_slots");
        if (!error && data) {
          const result = typeof data === "string" ? JSON.parse(data) : data;
          setRemaining(result.remaining_slots);
          setIsActive(result.is_active);
        }
      } catch {
        // fallback
      }
    };
    fetchSlots();
  }, []);

  const hasDiscount = isActive && remaining !== null && remaining > 0;

  const features = [
    "Perfil profissional com bio IA",
    "Até 8 imóveis ativos com páginas próprias",
    "Até 10 fotos por imóvel",
    "Leads ilimitados + CRM",
    "2 imóveis em destaque",
    "Sistema de avaliações",
    "Analytics 30 dias",
    "QR Code personalizado",
    "Integração WhatsApp",
    "Sem marca d'água"
  ];

  return (
    <section className="py-12 sm:py-16 md:py-20 px-4">
      <div className="container mx-auto max-w-4xl">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-bold leading-tight px-2">
            Um plano completo. Sem pegadinha.
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-4 sm:mb-6 px-2">
            Tudo que você viu acima, por um valor que cabe no seu mês
          </p>
        </div>

        <div className="max-w-lg mx-auto">
          <div className="relative p-6 sm:p-8 rounded-2xl border bg-gradient-hero border-primary shadow-glow">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-primary text-primary-foreground rounded-full text-xs font-semibold">
              🎯 Plano Corretor
            </div>

            <div className="text-center mb-8">
              <h3 className="text-xl sm:text-2xl font-bold mb-2">Plano Corretor</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mb-4">Seu site profissional completo</p>
              <div className="mb-2">
                <span className="text-3xl sm:text-4xl font-bold">R$ 49</span>
                <span className="text-sm sm:text-base text-muted-foreground ml-1">/mês</span>
              </div>
              <p className="text-xs text-primary font-medium">
                ✨ Grátis por 30 dias
              </p>
            </div>

            <ul className="space-y-3 mb-8">
              {features.map((feature, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <Check className="w-4 sm:w-5 h-4 sm:h-5 text-primary flex-shrink-0 mt-0.5" />
                  <span className="text-sm sm:text-base text-foreground">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>

            <Button asChild variant="default" className="w-full mb-3" size="lg">
              <Link to="/login">Começar Grátis por 30 Dias</Link>
            </Button>
            
            <p className="text-xs text-muted-foreground text-center">
              Sem cartão de crédito • Cancele quando quiser
            </p>
          </div>
        </div>

        <div className="text-center mt-8 sm:mt-12">
          {hasDiscount ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <span className="text-sm font-medium text-primary">
                🎁 Condição especial: R$ 24,50/mês (restam {remaining} vagas)
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 border border-border">
              <span className="text-sm font-medium text-muted-foreground">
                Vagas com desconto esgotadas. Plano Corretor: R$ 49/mês
              </span>
            </div>
          )}
          <p className="text-xs sm:text-sm text-muted-foreground mt-4">
            30 dias grátis para testar. Cancele quando quiser, sem burocracia.
          </p>
        </div>
      </div>
    </section>
  );
};
