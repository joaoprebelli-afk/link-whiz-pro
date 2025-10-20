import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lock, Home } from "lucide-react";

export const ImoveisLockedCard = () => {
  return (
    <div className="pt-8">
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          🏠 Imóveis em Destaque
        </h2>
      </div>

      <Card className="border-2 border-dashed border-gray-300 bg-gray-50">
        <CardContent className="py-12 text-center space-y-4">
          <div className="flex justify-center gap-2 text-gray-400">
            <Home className="w-12 h-12" />
            <Lock className="w-8 h-8" />
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              Showcase de Imóveis Disponível no Plano Pro
            </h3>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Exiba seus imóveis em destaque na sua página pública e receba mais contatos qualificados.
            </p>
          </div>

          <Button
            variant="outline"
            className="border-2 border-primary text-primary hover:bg-primary hover:text-white"
            onClick={() => window.open('/planos', '_blank')}
          >
            Conhecer Plano Pro
          </Button>

          <div className="pt-4 border-t border-gray-200 max-w-md mx-auto">
            <p className="text-xs text-gray-500">
              ✨ Plano Pro inclui: Até 50 imóveis cadastrados, página profissional completa, 
              QR codes personalizados e muito mais.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
