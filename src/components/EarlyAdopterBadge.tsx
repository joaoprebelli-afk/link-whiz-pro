import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function EarlyAdopterBadge() {
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    const fetchSlots = async () => {
      try {
        const { data, error } = await supabase.rpc("get_early_adopter_slots");
        if (!error && data) {
          const result = typeof data === "string" ? JSON.parse(data) : data;
          setIsActive(result.is_active);
        }
      } catch {
        // fallback
      } finally {
        setLoading(false);
      }
    };
    fetchSlots();
  }, []);

  if (loading) {
    return (
      <div className="mt-6 max-w-2xl mx-auto px-4">
        <div className="bg-muted/50 rounded-lg px-4 py-3 text-center animate-pulse h-16" />
      </div>
    );
  }

  if (!isActive) {
    return (
      <div className="mt-6 max-w-2xl mx-auto px-4">
        <div className="bg-muted/50 border border-border rounded-lg px-4 py-3 text-center">
          <p className="text-muted-foreground text-sm font-medium">
            Plano Corretor: R$ 49/mês — teste grátis por 30 dias
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 max-w-2xl mx-auto px-4">
      <div className="bg-primary/10 border-2 border-primary rounded-lg px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full font-bold">
            OFERTA DE LANÇAMENTO
          </span>
        </div>
        <p className="text-foreground font-bold text-lg mt-2">
          🎉 30 dias grátis + primeiro mês por R$ 24,50
        </p>
        <p className="text-muted-foreground text-sm mt-1">
          Depois R$ 49/mês. Cancele quando quiser.
        </p>
      </div>
    </div>
  );
}
