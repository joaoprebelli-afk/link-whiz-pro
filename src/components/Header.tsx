import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Share2 } from "lucide-react";

interface HeaderProps {
  isLoggedIn?: boolean;
  userPhoto?: string;
  userName?: string;
  onLogout?: () => void;
  userPlan?: string | null;
  primarySlug?: string | null;
  onShare?: () => void;
}

export const Header = ({ 
  isLoggedIn = false, 
  userPhoto, 
  userName, 
  onLogout,
  userPlan,
  primarySlug,
  onShare
}: HeaderProps) => {
  const getPlanBadge = (plan: string | null | undefined) => {
    if (!plan || plan === 'gratuito' || plan === 'free') {
      return { label: 'Free', variant: 'secondary' as const };
    }
    if (plan === 'autonomo') {
      return { label: 'Autônomo', variant: 'default' as const };
    }
    if (plan === 'profissional') {
      return { label: 'Profissional', variant: 'default' as const };
    }
    if (plan === 'premium') {
      return { label: 'Premium', variant: 'default' as const };
    }
    return { label: plan, variant: 'secondary' as const };
  };

  const planBadge = getPlanBadge(userPlan);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card backdrop-blur-sm border-b border-border shadow-lg safe-top">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 sm:h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <MessageCircle className="w-7 h-7 text-primary" />
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            ImobiZap
          </span>
        </Link>

        <nav>
          {isLoggedIn ? (
            <div className="flex items-center gap-2 md:gap-4">
              {/* Plan Badge */}
              <Badge variant={planBadge.variant} className="hidden sm:flex">
                {planBadge.label}
              </Badge>
              
              {/* Share Button */}
              {primarySlug && onShare && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={onShare}
                  className="hidden md:flex"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Compartilhar
                </Button>
              )}

              {/* User Info */}
              <div className="flex items-center gap-2">
                {userPhoto && (
                  <img 
                    src={userPhoto} 
                    alt={userName || "User"} 
                    className="w-8 h-8 rounded-full border-2 border-primary"
                  />
                )}
                <span className="text-sm text-muted-foreground hidden lg:block">
                  {userName}
                </span>
              </div>

              {/* Logout */}
              <Button variant="ghost" size="sm" onClick={onLogout} className="min-h-[44px] min-w-[44px]">
                Sair
              </Button>
            </div>
          ) : (
            <Button asChild variant="default">
              <Link to="/login">Login</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
};
