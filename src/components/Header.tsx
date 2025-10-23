import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";

interface HeaderProps {
  isLoggedIn?: boolean;
  userPhoto?: string;
  userName?: string;
  onLogout?: () => void;
}

export const Header = ({ isLoggedIn = false, userPhoto, userName, onLogout }: HeaderProps) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background backdrop-blur-sm border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <MessageCircle className="w-7 h-7 text-primary" />
          <span className="text-xl font-bold">Imobizap</span>
        </Link>

        <nav>
          {isLoggedIn ? (
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="sm">
                <Link to="/planos">Fazer Upgrade</Link>
              </Button>
              <div className="flex items-center gap-2">
                {userPhoto && (
                  <img 
                    src={userPhoto} 
                    alt={userName || "User"} 
                    className="w-8 h-8 rounded-full"
                  />
                )}
                {userName && <span className="text-sm text-muted-foreground">{userName}</span>}
              </div>
              <Button variant="ghost" size="sm" onClick={onLogout}>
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
