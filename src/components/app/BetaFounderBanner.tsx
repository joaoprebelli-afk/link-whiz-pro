import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sparkles, Gift, CheckCircle2 } from "lucide-react";

export const BetaFounderBanner = () => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <Card className="mb-6 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border-primary/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full -mr-20 -mt-20" />
        <CardContent className="p-6 relative">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div className="flex-shrink-0">
              <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
            </div>
            <div className="flex-1 space-y-3">
              <h3 className="text-xl font-bold">
                🎉 Parabéns, você é um Founder Beta!
              </h3>
              <p className="text-sm text-muted-foreground">
                Você está testando gratuitamente os recursos do plano Corretor Autônomo antes do lançamento oficial.
                Ao encerrar o Beta, você terá <strong className="text-primary">30% de desconto por 3 meses</strong> no upgrade para o plano Corretor Autônomo.
              </p>
              <Button 
                onClick={() => setShowModal(true)}
                className="bg-green-600 hover:bg-green-700 gap-2"
              >
                <Gift className="h-4 w-4" />
                Garantir meu desconto de Founder
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Gift className="h-6 w-6 text-primary" />
              Seu Desconto Founder
            </DialogTitle>
            <DialogDescription className="space-y-4 pt-4">
              <p className="text-base">
                Seu desconto Founder será aplicado <strong>automaticamente</strong> no upgrade quando os planos pagos forem liberados.
              </p>
              
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">30% de desconto por 3 meses no plano Corretor Autônomo</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Acesso antecipado a novos recursos</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">Seu feedback ajuda a moldar o produto</span>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                Continue usando o ImobiZap e você será notificado assim que os planos pagos estiverem disponíveis.
              </p>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
};
