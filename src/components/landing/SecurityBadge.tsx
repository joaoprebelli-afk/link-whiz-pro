import { Shield } from "lucide-react";

export const SecurityBadge = () => {
  return (
    <section className="py-8 sm:py-12 md:py-16 px-4 bg-card/30">
      <div className="container mx-auto max-w-4xl">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex-shrink-0">
            <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary/10">
              <Shield className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
            </div>
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold mb-1">🔒 LGPD-ready</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Seus dados e os dados dos seus clientes estão protegidos. A ImobiZap segue as diretrizes da LGPD (Lei Geral de Proteção de Dados).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
