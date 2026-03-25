import { Button } from "@/components/ui/button";
import { Search, MessageSquare } from "lucide-react";

interface NotFoundCTAProps {
  corretorName: string;
  onSearchClick: () => void;
  onWhatsAppClick: () => void;
}

export const NotFoundCTA = ({ corretorName, onSearchClick, onWhatsAppClick }: NotFoundCTAProps) => {
  return (
    <div className="bg-gradient-to-br from-primary/5 via-background to-primary/3 rounded-2xl p-6 md:p-8 border border-primary/10 text-center space-y-4">
      <div className="space-y-2">
        <h3 className="text-lg md:text-xl font-semibold text-foreground">
          Não encontrou o imóvel ideal? 🔍
        </h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Me diga o que você procura e eu busco as melhores opções pra você — sem compromisso.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-sm mx-auto">
        <Button
          onClick={onSearchClick}
          className="h-12 text-sm font-semibold rounded-xl flex-1"
        >
          <Search className="w-4 h-4 mr-2" />
          Me ajude a encontrar
        </Button>
        <Button
          onClick={onWhatsAppClick}
          variant="outline"
          className="h-12 text-sm font-semibold rounded-xl flex-1 border-green-300 text-green-700 hover:bg-green-50"
        >
          <MessageSquare className="w-4 h-4 mr-2" />
          Falar no WhatsApp
        </Button>
      </div>
    </div>
  );
};
