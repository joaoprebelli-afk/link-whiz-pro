import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

export const BioLockedCard = () => {
  const navigate = useNavigate();

  return (
    <Card className="border-2 border-primary/20 bg-card/50 backdrop-blur-sm">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold">Bio profissional — disponível no Corretor Autônomo</h3>
        </div>
        
        <div className="space-y-2 pl-13">
          <div className="h-4 bg-muted/50 rounded blur-sm w-full"></div>
          <div className="h-4 bg-muted/50 rounded blur-sm w-5/6"></div>
          <div className="h-4 bg-muted/50 rounded blur-sm w-4/6"></div>
        </div>

        <ul className="space-y-2 text-sm text-muted-foreground pl-13">
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">✓</span>
            <span>CRECI verificado e áreas de atuação</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">✓</span>
            <span>Segmentos e especialidades em destaque</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary mt-0.5">✓</span>
            <span>Redes sociais e links profissionais</span>
          </li>
        </ul>

        <Button 
          onClick={() => navigate('/planos#starter')}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          Ativar no Corretor Autônomo
        </Button>
      </CardContent>
    </Card>
  );
};
