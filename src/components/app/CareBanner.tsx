import { Heart } from "lucide-react";

export const CareBanner = () => {
  return (
    <div className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-950/30 dark:to-rose-950/30 border border-pink-200 dark:border-pink-800/50">
      <div className="flex-shrink-0 p-2 rounded-full bg-pink-100 dark:bg-pink-900/50">
        <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
      </div>
      <div>
        <p className="text-sm font-medium text-pink-900 dark:text-pink-100">
          ImobiZap CARE
        </p>
        <p className="text-xs text-pink-700 dark:text-pink-300 mt-1">
          Ao assinar o Plano Autônomo, você ajuda automaticamente animais, idosos, crianças 
          e projetos esportivos — sem pagar nada a mais.
        </p>
      </div>
    </div>
  );
};
