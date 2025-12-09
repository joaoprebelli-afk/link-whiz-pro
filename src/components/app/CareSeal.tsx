import { Heart, Home } from "lucide-react";

interface CareSealProps {
  className?: string;
}

export const CareSeal = ({ className = "" }: CareSealProps) => {
  return (
    <div className={`flex items-center justify-center gap-2 text-xs text-muted-foreground ${className}`}>
      <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800/50">
        <div className="relative">
          <Home className="w-3.5 h-3.5 text-pink-400" />
          <Heart className="w-2 h-2 text-pink-500 fill-pink-500 absolute -top-0.5 -right-0.5" />
        </div>
        <span className="text-pink-600 dark:text-pink-400">
          Este corretor contribui com o ImobiZap CARE
        </span>
      </div>
    </div>
  );
};
