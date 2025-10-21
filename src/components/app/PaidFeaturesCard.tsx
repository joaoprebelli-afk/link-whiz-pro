import { Card, CardContent } from "@/components/ui/card";
import { Rocket, CheckCircle2 } from "lucide-react";

export const PaidFeaturesCard = () => {
  return (
    <Card className="mb-6 border-border/50 bg-muted/30">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className="flex-shrink-0">
            <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
              <Rocket className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="flex-1 space-y-3">
            <h3 className="font-semibold text-lg">
              💎 Recursos pagos liberados no modo Beta:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                <span className="text-sm">Adicionar e editar imóveis</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                <span className="text-sm">Editar bio profissional</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                <span className="text-sm">Adicionar redes sociais</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              📅 Esses recursos estarão disponíveis apenas no plano Corretor Autônomo após o fim do Beta.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
