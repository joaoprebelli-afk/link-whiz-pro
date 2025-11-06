import { Star, CheckCircle, Diamond } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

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

    // Track badge click
    try {
      await supabase.rpc("increment_badge_clicks", {
        link_slug: slug,
        link_alias: alias || null,
        utm_source_param: utmSource || null,
      });
    } catch (error) {
      console.error("Error tracking badge click:", error);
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
      className={`${config.className} shadow-lg transition-all cursor-pointer ${
        clickable ? "hover:scale-105" : ""
      } flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold`}
    >
      {config.icon}
      {config.text}
    </Badge>
  );
};
