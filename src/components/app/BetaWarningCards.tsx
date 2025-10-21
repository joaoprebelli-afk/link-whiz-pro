import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gift, Rocket, AlertTriangle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BetaWarningCardsProps {
  userPlan: string;
}

export const BetaWarningCards = ({ userPlan }: BetaWarningCardsProps) => {
  const navigate = useNavigate();
  const [dismissedCards, setDismissedCards] = useState<string[]>([]);

  // Carregar cards dismissados do localStorage
  useEffect(() => {
    const dismissed = localStorage.getItem('dismissedBetaCards');
    if (dismissed) {
      setDismissedCards(JSON.parse(dismissed));
    }
  }, []);

  // Só exibir para usuários do plano free/gratuito
  const isPlanFree = userPlan === 'free' || userPlan === 'gratuito';
  if (!isPlanFree) return null;

  const dismissCard = (cardId: string) => {
    const newDismissed = [...dismissedCards, cardId];
    setDismissedCards(newDismissed);
    localStorage.setItem('dismissedBetaCards', JSON.stringify(newDismissed));
  };

  return (
    <div className="space-y-4 mb-8 animate-in fade-in duration-500">
      {/* Card 1 - Promoção ativa */}
      {!dismissedCards.includes('promo') && (
        <Card className="border-primary/50 bg-primary/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -mr-16 -mt-16" />
          <CardContent className="p-4 sm:p-6 relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 h-6 w-6"
              onClick={() => dismissCard('promo')}
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <Gift className="h-6 w-6 text-primary" />
                </div>
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="font-semibold text-lg">
                  🎁 Você está testando recursos do plano Corretor Autônomo gratuitamente!
                </h3>
                <p className="text-sm text-muted-foreground">
                  Ganhe <strong className="text-primary">30% de desconto</strong> por 3 meses ao fazer o upgrade quando o período Beta acabar.
                </p>
                <Button 
                  onClick={() => navigate('/planos?promo=beta30')}
                  className="mt-2"
                  size="sm"
                >
                  Fazer upgrade com desconto
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Card 2 - Recursos Premium liberados */}
      {!dismissedCards.includes('features') && (
        <Card className="border-border/50 bg-muted/30 relative">
          <CardContent className="p-4 sm:p-6 relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 h-6 w-6"
              onClick={() => dismissCard('features')}
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <Rocket className="h-6 w-6 text-primary" />
                </div>
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="font-semibold text-lg">
                  🚀 Recursos pagos liberados temporariamente:
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-primary">✓</span>
                    </div>
                    <span>Adicionar e editar imóveis</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-primary">✓</span>
                    </div>
                    <span>Editar bio profissional</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-primary">✓</span>
                    </div>
                    <span>Adicionar redes sociais</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground pt-2">
                  Aproveite enquanto o modo Beta está ativo!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Card 3 - Lembrete de ativação */}
      {!dismissedCards.includes('reminder') && (
        <Card className="border-yellow-500/50 bg-yellow-500/5 relative">
          <CardContent className="p-4 sm:p-6 relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 h-6 w-6"
              onClick={() => dismissCard('reminder')}
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm">
                  <strong>Lembre-se:</strong> após o Beta, esses recursos estarão disponíveis apenas no plano Corretor Autônomo.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};