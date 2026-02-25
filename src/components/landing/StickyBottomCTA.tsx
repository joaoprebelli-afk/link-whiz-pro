import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Rocket } from "lucide-react";

export const StickyBottomCTA = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrollPercent =
        window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
      setVisible(scrollPercent > 0.3);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 md:hidden">
      <Link
        to="/login"
        className="flex flex-col items-center justify-center w-full rounded-xl py-3 px-4 shadow-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white min-h-[44px]"
      >
        <span className="font-bold text-base flex items-center gap-2">
          <Rocket className="w-5 h-5" />
          Criar Meu Site Grátis
        </span>
        <span className="text-xs opacity-90 mt-0.5">
          30 dias grátis • Sem cartão
        </span>
      </Link>
    </div>
  );
};
