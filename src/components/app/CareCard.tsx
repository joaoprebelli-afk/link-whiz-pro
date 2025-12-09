import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Heart, ArrowRight } from "lucide-react";

export const CareCard = () => {
  return (
    <Card className="border-pink-200 dark:border-pink-900/50 bg-gradient-to-br from-pink-50/50 to-background dark:from-pink-950/20 overflow-hidden">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          {/* Icon */}
          <div className="flex-shrink-0 p-3 rounded-xl bg-pink-100 dark:bg-pink-900/30">
            <Heart className="w-6 h-6 text-pink-500 fill-pink-500" />
          </div>

          {/* Content */}
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-lg">ImobiZap CARE</h3>
              <Badge variant="secondary" className="bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 text-xs">
                Incluso no Plano Autônomo
              </Badge>
            </div>
            
            <p className="text-sm text-muted-foreground">
              10% da sua assinatura é automaticamente destinada a causas sociais: proteção animal, 
              idosos, crianças e projetos esportivos — sem custo adicional para você.
            </p>

            <Link 
              to="/care" 
              className="inline-flex items-center gap-1 text-sm text-pink-600 dark:text-pink-400 hover:text-pink-700 dark:hover:text-pink-300 font-medium transition-colors"
            >
              Saber mais
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
