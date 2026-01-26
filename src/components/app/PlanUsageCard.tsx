import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { getPlanLimits, PLAN_PRO, isNearImoveisLimit } from "@/lib/planLimits";
import { Building2, Users, Star, CheckCircle2 } from "lucide-react";

interface PlanUsageStats {
  imoveisAtivos: number;
  leadsThisMonth: number;
  featuredCount: number;
}

interface PlanUsageCardProps {
  stats: PlanUsageStats;
  planType?: string | null;
}

export function PlanUsageCard({ stats, planType }: PlanUsageCardProps) {
  const limits = getPlanLimits(planType);
  
  const imoveisPercent = (stats.imoveisAtivos / limits.imoveis) * 100;
  const isNearLimit = isNearImoveisLimit(stats.imoveisAtivos, planType);
  const isAtLimit = stats.imoveisAtivos >= limits.imoveis;
  
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Plano Atual</CardTitle>
            <CardDescription className="mt-1">
              {PLAN_PRO.name}
            </CardDescription>
          </div>
          <Badge variant="default" className="bg-green-600 hover:bg-green-600">
            Beta Gratuita
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-5">
        {/* Imóveis Ativos */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Imóveis ativos</span>
            </div>
            <span className="text-sm text-muted-foreground">
              <span className={isNearLimit ? "text-orange-600 font-semibold" : isAtLimit ? "text-red-600 font-semibold" : ""}>
                {stats.imoveisAtivos}
              </span>
              {" / "}
              {limits.imoveis}
            </span>
          </div>
          <Progress 
            value={Math.min(imoveisPercent, 100)} 
            className={`h-2 ${isAtLimit ? "[&>div]:bg-red-500" : isNearLimit ? "[&>div]:bg-orange-500" : ""}`}
          />
          <p className="text-xs text-muted-foreground">
            2 em destaque + 6 na seção "Mais Imóveis"
          </p>
          {isAtLimit && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              ⚠️ Limite atingido. Arquive um imóvel para adicionar outro.
            </p>
          )}
          {isNearLimit && !isAtLimit && (
            <p className="text-xs text-orange-600">
              Você está próximo do limite de imóveis ativos
            </p>
          )}
        </div>
        
        {/* Leads */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Leads este mês</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {stats.leadsThisMonth} / ∞
            </span>
          </div>
          <Progress value={100} className="h-2 [&>div]:bg-green-500" />
          <p className="text-xs text-green-600 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Leads ilimitados no seu plano
          </p>
        </div>
        
        {/* Destaque */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Imóveis em destaque</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {stats.featuredCount} / {limits.featuredProperties}
            </span>
          </div>
          <Progress 
            value={(stats.featuredCount / limits.featuredProperties) * 100}
            className="h-2"
          />
        </div>

        {/* Features resumo */}
        <div className="pt-3 border-t">
          <p className="text-xs text-muted-foreground mb-2">Incluso no seu plano:</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="text-xs font-normal">
              10 imóveis total
            </Badge>
            <Badge variant="secondary" className="text-xs font-normal">
              10 fotos/imóvel
            </Badge>
            <Badge variant="secondary" className="text-xs font-normal">
              Métricas 30 dias
            </Badge>
            <Badge variant="secondary" className="text-xs font-normal">
              Reviews ilimitados
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default PlanUsageCard;
