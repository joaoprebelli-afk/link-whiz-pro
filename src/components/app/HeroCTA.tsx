import { Button } from "@/components/ui/button";
import { Search, MessageSquare } from "lucide-react";

interface HeroCTAProps {
  corretorName: string;
  cidade?: string;
  segmentos?: string[];
  onFindProperty: () => void;
  onWhatsApp: () => void;
  propertiesCount: number;
}

export const HeroCTA = ({ corretorName, cidade, segmentos, onFindProperty, onWhatsApp, propertiesCount }: HeroCTAProps) => {
  const firstName = corretorName?.split(' ')[0] || 'seu corretor';
  const specialty = segmentos?.length ? segmentos.slice(0, 2).join(' e ') : null;

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 md:p-8 space-y-4 shadow-xl relative overflow-hidden">
      {/* Subtle pattern */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
        backgroundSize: '24px 24px',
      }} />

      <div className="relative space-y-3">
        <h2 className="text-xl md:text-2xl font-bold leading-tight">
          Encontre seu imóvel ideal 🏡
        </h2>
        <p className="text-sm md:text-base text-white/75 max-w-lg">
          {cidade && specialty
            ? `${firstName} é especialista em ${specialty} em ${cidade}. ${propertiesCount > 0 ? `${propertiesCount} imóveis disponíveis.` : ''}`
            : cidade
              ? `${firstName} atende em ${cidade}. ${propertiesCount > 0 ? `${propertiesCount} imóveis disponíveis.` : ''}`
              : `${firstName} pode te ajudar a encontrar o imóvel perfeito.`
          }
        </p>
      </div>

      <div className="relative flex flex-col sm:flex-row gap-3">
        <Button
          onClick={onFindProperty}
          className="h-12 px-6 text-sm font-semibold rounded-xl bg-white text-slate-900 hover:bg-white/90 shadow-lg transition-all active:scale-[0.97]"
        >
          <Search className="w-4 h-4 mr-2" />
          Encontrar imóvel ideal
        </Button>
        <Button
          onClick={onWhatsApp}
          variant="outline"
          className="h-12 px-6 text-sm font-semibold rounded-xl bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white transition-all active:scale-[0.97]"
        >
          <MessageSquare className="w-4 h-4 mr-2" />
          Falar no WhatsApp
        </Button>
      </div>
    </div>
  );
};
