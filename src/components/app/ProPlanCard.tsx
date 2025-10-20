import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Lock } from "lucide-react";

export const ProPlanCard = () => {
  return (
    <Card className="mb-8 border-primary/30 bg-gradient-to-br from-primary/5 to-background">
      <CardHeader>
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
            <Zap className="h-5 w-5 text-primary" />
          </div>
          <CardTitle className="text-xl">Plano Pro em breve</CardTitle>
        </div>
        <CardDescription>
          A integração automática via ZAPI estará disponível apenas no plano Pro
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">
          Você será notificado quando o recurso for lançado oficialmente.
        </p>
        <Button disabled variant="secondary" className="w-full sm:w-auto gap-2 opacity-50 cursor-not-allowed">
          <Lock className="h-4 w-4" />
          Em breve
        </Button>
      </CardContent>
    </Card>
  );
};
