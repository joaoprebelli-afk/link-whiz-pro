import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface SlotData {
  remaining_slots: number;
  total_slots: number;
  early_adopters_count: number;
}

export const EarlyAdopterBadge = () => {
  const [data, setData] = useState<SlotData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSlots = async () => {
    try {
      const { data: result, error } = await supabase.functions.invoke("early-adopter-slots");
      if (!error && result) {
        setData(result as SlotData);
      }
    } catch (e) {
      console.error("Erro ao buscar vagas:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
    const interval = setInterval(fetchSlots, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="mt-4 px-4 py-3 rounded-xl border-2 border-emerald-500 bg-emerald-500/10 text-center animate-pulse">
        <span className="text-sm font-bold text-emerald-400">Carregando vagas...</span>
      </div>
    );
  }

  if (!data) return null;

  const { remaining_slots } = data;
  const isUrgent = remaining_slots <= 10 && remaining_slots > 0;
  const isClosed = remaining_slots <= 0;

  if (isClosed) {
    return (
      <div className="mt-4 px-4 py-3 rounded-xl border-2 border-red-500 bg-red-500/10 text-center">
        <span className="text-sm sm:text-base font-bold text-red-400">
          🔒 Promoção encerrada — 30 vagas preenchidas!
        </span>
      </div>
    );
  }

  return (
    <div
      className={`mt-4 px-4 py-3 rounded-xl border-2 text-center ${
        isUrgent
          ? "border-red-500 bg-red-500/10 animate-pulse"
          : "border-emerald-500 bg-emerald-500/10"
      }`}
    >
      {isUrgent && (
        <span className="inline-block mb-1 px-2 py-0.5 rounded-full bg-red-500 text-white text-xs font-bold uppercase tracking-wide">
          Últimas vagas!
        </span>
      )}
      <p className={`text-sm sm:text-base font-bold ${isUrgent ? "text-red-400" : "text-emerald-400"}`}>
        🔥 Restam apenas {remaining_slots} vagas com 50% OFF vitalício
        <br className="sm:hidden" />
        <span className="hidden sm:inline"> — </span>
        <span className="text-xs sm:text-sm font-semibold opacity-90">
          R$ 24,50/mês ao invés de R$ 49
        </span>
      </p>
    </div>
  );
};
