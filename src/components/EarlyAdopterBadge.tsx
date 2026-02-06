export function EarlyAdopterBadge() {
  return (
    <div className="mt-6 max-w-2xl mx-auto px-4">
      <div className="bg-destructive/10 border-2 border-destructive rounded-lg px-4 py-3 text-center animate-pulse">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="text-destructive font-bold text-lg">
            🔥 Restam apenas 29 vagas
          </span>
          <span className="bg-destructive text-destructive-foreground text-xs px-2 py-1 rounded-full font-bold">
            ÚLTIMAS VAGAS!
          </span>
        </div>
        <p className="text-muted-foreground text-sm mt-1">
          com 50% OFF vitalício (R$ 24,50/mês ao invés de R$ 49)
        </p>
      </div>
    </div>
  );
}
