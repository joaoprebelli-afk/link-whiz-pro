import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, CheckCircle, Diamond, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BadgeUpgradeCardProps {
  currentPlan: string;
  currentBadge: "destaque" | "verificado" | "vip" | null;
}

export const BadgeUpgradeCard = ({
  currentPlan,
  currentBadge,
}: BadgeUpgradeCardProps) => {
  const navigate = useNavigate();

  const getBadgeInfo = () => {
    switch (currentBadge) {
      case "destaque":
        return {
          icon: <Star className="w-6 h-6 fill-yellow-400 text-yellow-400" />,
          title: "Badge: Destaque ⭐",
          description: "Seu perfil tem o badge de Destaque",
          upgrade: {
            text: "Quer o selo Verificado ImobiZap?",
            plan: "Pro",
            price: "R$ 99/mês",
            badge: "✅ Verificado ImobiZap",
          },
        };
      case "verificado":
        return {
          icon: <CheckCircle className="w-6 h-6 text-emerald-500" />,
          title: "Badge: Corretor Verificado ✅",
          description: "Seu perfil é verificado pelo ImobiZap",
          upgrade: {
            text: "Quer o selo VIP exclusivo?",
            plan: "Master",
            price: "R$ 197/mês",
            badge: "💎 Corretor VIP",
          },
        };
      case "vip":
        return {
          icon: <Diamond className="w-6 h-6 fill-purple-600 text-purple-600" />,
          title: "Badge: Corretor VIP 💎",
          description: "Você tem o badge mais exclusivo!",
          upgrade: null,
        };
      default:
        return {
          icon: null,
          title: "Sem Badge",
          description: "Seu perfil ainda não tem um badge",
          upgrade: {
            text: "Quer destacar seu perfil?",
            plan: "Autônomo",
            price: "R$ 39/mês",
            badge: "⭐ Destaque",
          },
        };
    }
  };

  const info = getBadgeInfo();

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            {info.icon && (
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
                {info.icon}
              </div>
            )}
            <div className="flex-1">
              <h3 className="font-semibold text-lg">{info.title}</h3>
              <p className="text-sm text-slate-600">{info.description}</p>
            </div>
          </div>

          {info.upgrade && (
            <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-lg p-4 space-y-3">
              <p className="font-medium text-slate-900">{info.upgrade.text}</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-emerald-700">
                    Plano {info.upgrade.plan}
                  </p>
                  <p className="text-xs text-slate-600">{info.upgrade.price}</p>
                  <p className="text-sm font-medium mt-1">{info.upgrade.badge}</p>
                </div>
                <Button
                  onClick={() => navigate("/planos")}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  Fazer Upgrade
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
