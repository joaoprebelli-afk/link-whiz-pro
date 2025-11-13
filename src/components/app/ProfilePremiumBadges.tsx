import { Star, Shield, Trophy, Diamond, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getBadgeLabel, type Gender } from "@/lib/genderUtils";

interface ProfilePremiumBadgesProps {
  plan?: string;
  creci?: string;
  reviewsCount?: number;
  reviewsAverage?: number;
  gender?: Gender;
}

export const ProfilePremiumBadges = ({
  plan,
  creci,
  reviewsCount = 0,
  reviewsAverage = 0,
  gender = null,
}: ProfilePremiumBadgesProps) => {
  const badges = [];

  // Normalize plan name
  const planNormalized = plan
    ? plan.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    : null;

  // Plan badges with gender-aware labels
  if (planNormalized === "autonomo") {
    badges.push({
      icon: <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />,
      label: getBadgeLabel("destaque", gender),
      tooltip: "Plano Corretor Autônomo ativo",
      className: "bg-gradient-to-r from-yellow-400 to-yellow-500 text-white",
    });
  } else if (planNormalized === "profissional") {
    badges.push({
      icon: <Diamond className="w-4 h-4 fill-white text-white" />,
      label: getBadgeLabel("profissional", gender),
      tooltip: "Plano Profissional ativo",
      className: "bg-gradient-to-r from-purple-600 to-purple-700 text-white",
    });
  } else if (planNormalized === "premium") {
    badges.push({
      icon: <Crown className="w-4 h-4 fill-gold text-gold" />,
      label: getBadgeLabel("vip", gender),
      tooltip: "Plano Premium ativo",
      className: "bg-gradient-to-r from-gold to-gold-light text-white",
    });
  }

  // CRECI verified badge (neutral - no gender change)
  if (creci) {
    badges.push({
      icon: <Shield className="w-4 h-4 text-white" />,
      label: "CRECI Verificado",
      tooltip: `CRECI ${creci} validado`,
      className: "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white",
    });
  }

  // Top rated badge (>10 reviews with avg >4.5)
  if (reviewsCount >= 10 && reviewsAverage >= 4.5) {
    badges.push({
      icon: <Trophy className="w-4 h-4 fill-yellow-400 text-yellow-400" />,
      label: "Top Avaliado",
      tooltip: `${reviewsCount} avaliações com média ${reviewsAverage.toFixed(1)}`,
      className: "bg-gradient-to-r from-amber-500 to-amber-600 text-white",
    });
  }

  if (badges.length === 0) return null;

  return (
    <TooltipProvider>
      <div className="flex flex-wrap items-center justify-center gap-2 animate-fade-in">
        {badges.map((badge, index) => (
          <Tooltip key={index} delayDuration={0}>
            <TooltipTrigger asChild>
              <Badge
                className={`${badge.className} shadow-lg transition-all hover:scale-105 active:scale-95 cursor-help flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold`}
              >
                {badge.icon}
                <span className="hidden md:inline">{badge.label}</span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="md:hidden">
              <p>{badge.tooltip}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
};
