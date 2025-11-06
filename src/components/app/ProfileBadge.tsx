import { Star, CheckCircle, Diamond } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { trackBadgeClick } from "@/lib/analyticsUtils";

interface ProfileBadgeProps {
  badgeType: "destaque" | "verificado" | "vip" | null;
  slug?: string;
  alias?: string;
  utmSource?: string | null;
  clickable?: boolean;
}

export const ProfileBadge = ({
  badgeType,
  slug,
  alias,
  utmSource,
  clickable = true,
}: ProfileBadgeProps) => {
  if (!badgeType) return null;

  const handleBadgeClick = async () => {
    if (!clickable || !slug) return;

    // Track badge click with cross-browser compatible method
    try {
      await trackBadgeClick({
        link_slug: slug,
        link_alias: alias || null,
        utm_source_param: utmSource || null,
      });
    } catch (error) {
      console.warn("Error tracking badge click:", error);
    }
  };

  const getBadgeConfig = () => {
    switch (badgeType) {
      case "destaque":
        return {
          icon: <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />,
          text: "Destaque",
          className: "bg-gradient-to-r from-yellow-400 to-yellow-500 text-white hover:from-yellow-500 hover:to-yellow-600",
        };
      case "verificado":
        return {
          icon: <CheckCircle className="w-4 h-4 text-white" />,
          text: "Corretor Verificado ImobiZap",
          className: "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-700",
        };
      case "vip":
        return {
          icon: <Diamond className="w-4 h-4 fill-white text-white" />,
          text: "Corretor VIP",
          className: "bg-gradient-to-r from-purple-600 to-purple-700 text-white hover:from-purple-700 hover:to-purple-800",
        };
      default:
        return null;
    }
  };

  const config = getBadgeConfig();
  if (!config) return null;

  return (
    <Badge
      onClick={handleBadgeClick}
      className={`${config.className} shadow-xl transition-all ${
        clickable ? "cursor-pointer hover:scale-105 active:scale-95" : ""
      } flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs font-semibold whitespace-nowrap animate-pulse`}
      style={{
        animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      }}
    >
      {config.icon}
      <span className="hidden sm:inline">{config.text}</span>
      <span className="inline sm:hidden">
        {badgeType === "destaque" ? "⭐" : badgeType === "verificado" ? "✓" : "💎"}
      </span>
    </Badge>
  );
};
