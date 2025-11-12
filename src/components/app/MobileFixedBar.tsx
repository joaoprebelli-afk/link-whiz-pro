import { MessageSquare, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileFixedBarProps {
  onWhatsAppClick: () => void;
  onViewProperties: () => void;
  isLightboxOpen?: boolean;
}

export const MobileFixedBar = ({
  onWhatsAppClick,
  onViewProperties,
  isLightboxOpen = false,
}: MobileFixedBarProps) => {
  if (isLightboxOpen) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 md:hidden bg-primary shadow-2xl z-40 animate-slide-in-bottom">
      <div className="flex items-center gap-2 p-3">
        <Button
          onClick={onWhatsAppClick}
          className="flex-1 bg-white hover:bg-gray-100 text-primary font-poppins font-semibold h-12 shadow-lg transition-all hover:shadow-xl active:scale-95"
        >
          <MessageSquare className="w-5 h-5 mr-2" />
          WhatsApp
        </Button>
        <Button
          onClick={onViewProperties}
          variant="outline"
          className="flex-1 bg-primary-light hover:bg-primary-hover text-white border-none font-poppins font-semibold h-12 shadow-lg transition-all hover:shadow-xl active:scale-95"
        >
          <Home className="w-5 h-5 mr-2" />
          Ver Imóveis
        </Button>
      </div>
    </div>
  );
};
