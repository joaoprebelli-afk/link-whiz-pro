import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function EarlyAdopterBadge() {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);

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
        // fallback to static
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

  // Slots exhausted or inactive
  if (!isActive || (remaining !== null && remaining <= 0)) {
    return (
      <div className="mt-6 max-w-2xl mx-auto px-4">
        <div className="bg-muted/50 border border-border rounded-lg px-4 py-3 text-center">
          <p className="text-muted-foreground text-sm font-medium">
            Vagas com desconto esgotadas. Plano Corretor: R$ 49/mês
          </p>
        </div>
      </div>
    );
  }

  const isUrgent = remaining !== null && remaining <= 10;

  return (
    <div className="mt-6 max-w-2xl mx-auto px-4">
      <div
        className={`border-2 rounded-lg px-4 py-3 text-center ${
          isUrgent
            ? "bg-destructive/10 border-destructive animate-pulse"
            : "bg-destructive/10 border-destructive"
        }`}
      >
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="text-destructive font-bold text-lg">
            🔥 Restam apenas {remaining} vagas
          </span>
          {isUrgent && (
            <span className="bg-destructive text-destructive-foreground text-xs px-2 py-1 rounded-full font-bold">
              ÚLTIMAS VAGAS!
            </span>
          )}
        </div>
        <p className="text-muted-foreground text-sm mt-1">
          com 50% OFF vitalício (R$ 24,50/mês ao invés de R$ 49)
        </p>
      </div>
    </div>
  );
}
