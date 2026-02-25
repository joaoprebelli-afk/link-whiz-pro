export const Footer = () => {
  return (
    <footer className="py-12 px-4 border-t border-border">
      <div className="container mx-auto max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <img src="/logo-imobizap.png" alt="ImobiZap" className="h-6 w-auto" />
          </div>
          
          <p className="text-sm text-muted-foreground">
            © 2025 Imobizap. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};
