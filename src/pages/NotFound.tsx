import { ArrowLeft, Home, Search, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen min-h-screen-ios flex-col items-center justify-center bg-background p-4">
      <div className="text-center max-w-md">
        {/* Icone amigável */}
        <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
          <Search className="h-10 w-10 text-muted-foreground" />
        </div>
        
        {/* Título */}
        <h1 className="text-5xl font-bold text-foreground mb-2">404</h1>
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Página não encontrada
        </h2>
        
        {/* Descrição */}
        <p className="text-muted-foreground mb-8 leading-relaxed">
          Ops! A página que você procura não existe ou foi movida. 
          Verifique o endereço ou explore outras opções abaixo.
        </p>
        
        {/* Botões de ação */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            onClick={() => navigate('/')}
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Ir para o início
          </Button>
          <Button 
            variant="outline"
            onClick={() => navigate(-1)}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>
        
        {/* Links úteis */}
        <div className="mt-10 pt-6 border-t border-border">
          <p className="text-sm text-muted-foreground mb-4">Páginas úteis:</p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <button 
              onClick={() => navigate('/login')}
              className="text-primary hover:underline"
            >
              Entrar
            </button>
            <span className="text-muted-foreground">•</span>
            <button 
              onClick={() => navigate('/termos')}
              className="text-primary hover:underline"
            >
              Termos de Uso
            </button>
            <span className="text-muted-foreground">•</span>
            <button 
              onClick={() => navigate('/privacidade')}
              className="text-primary hover:underline"
            >
              Privacidade
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
