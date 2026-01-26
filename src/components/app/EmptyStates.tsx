import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, Users, Home, Star, AlertCircle, TrendingUp, Share2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    variant?: "default" | "outline" | "secondary";
  };
}

export const EmptyState = ({ title, description, icon, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
    {icon && (
      <div className="mb-4 text-muted-foreground">
        {icon}
      </div>
    )}
    <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
    <p className="text-sm text-muted-foreground max-w-md mb-6">{description}</p>
    {action && (
      <Button onClick={action.onClick} variant={action.variant || "default"}>
        {action.label}
      </Button>
    )}
  </div>
);

// Empty state para métricas - versão melhorada
interface MetricsEmptyStateProps {
  onCopyLink?: () => void;
}

export const MetricsEmptyState = ({ onCopyLink }: MetricsEmptyStateProps) => (
  <Card className="border-dashed border-2">
    <CardContent className="py-12">
      <div className="flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-950 dark:to-cyan-950 flex items-center justify-center mb-6">
          <TrendingUp className="w-10 h-10 text-blue-600 dark:text-blue-400" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">Ainda não há dados</h3>
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          Compartilhe seu link para começar a receber visitantes e gerar leads! Suas métricas aparecerão aqui automaticamente.
        </p>
        {onCopyLink && (
          <Button onClick={onCopyLink} className="gap-2">
            <Share2 className="w-4 h-4" />
            Copiar link do meu perfil
          </Button>
        )}
      </div>
    </CardContent>
  </Card>
);

// Empty state para leads
interface LeadsEmptyStateProps {
  onViewProfile?: () => void;
}

export const LeadsEmptyState = ({ onViewProfile }: LeadsEmptyStateProps) => (
  <Card className="border-dashed">
    <CardContent className="py-12">
      <EmptyState
        icon={<Users className="w-16 h-16" />}
        title="Você ainda não recebeu leads"
        description="Quando um cliente clicar em 'Falar com corretor' no seu link profissional, os leads aparecerão aqui automaticamente."
        action={onViewProfile ? {
          label: "Ver meu link profissional",
          onClick: onViewProfile,
          variant: "outline"
        } : undefined}
      />
    </CardContent>
  </Card>
);

// Empty state para imóveis
interface ImoveisEmptyStateProps {
  onAddProperty?: () => void;
}

export const ImoveisEmptyState = ({ onAddProperty }: ImoveisEmptyStateProps) => (
  <Card className="border-dashed">
    <CardContent className="py-12">
      <EmptyState
        icon={<Home className="w-16 h-16" />}
        title="Nenhum imóvel cadastrado ainda"
        description="Adicione seu primeiro imóvel para começar a receber leads de clientes interessados."
        action={onAddProperty ? {
          label: "Cadastrar meu primeiro imóvel",
          onClick: onAddProperty
        } : undefined}
      />
    </CardContent>
  </Card>
);

// Empty state para destaques - sem imóveis
export const DestaquesNoPropertyEmptyState = () => {
  const navigate = useNavigate();
  
  return (
    <Card className="border-dashed">
      <CardContent className="py-12">
        <EmptyState
          icon={<Home className="w-16 h-16" />}
          title="Você ainda não tem imóveis para destacar"
          description="Cadastre um imóvel na aba 'Imóveis' e depois volte aqui para escolher qual será o destaque do seu link profissional."
          action={{
            label: "Ir para Imóveis",
            onClick: () => navigate('/app/imoveis'),
            variant: "outline"
          }}
        />
      </CardContent>
    </Card>
  );
};

// Empty state para destaques - nenhum selecionado
export const DestaquesNoSelectionEmptyState = () => (
  <div className="py-6 px-4 bg-muted/30 rounded-lg border border-border text-center">
    <Star className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
    <h4 className="font-medium text-foreground mb-1">Nenhum imóvel em destaque selecionado</h4>
    <p className="text-sm text-muted-foreground">
      Escolha um imóvel para destacar no seu link. Ele aparecerá em primeiro lugar para seus clientes.
    </p>
  </div>
);

// Empty state para perfil não encontrado (página pública)
interface ProfileNotFoundProps {
  onGoHome?: () => void;
}

export const ProfileNotFoundState = ({ onGoHome }: ProfileNotFoundProps) => {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="py-12">
          <EmptyState
            icon={<AlertCircle className="w-16 h-16 text-orange-500" />}
            title="Perfil não encontrado"
            description="Este link de corretor não está ativo. Verifique se o endereço está correto ou peça um novo link para o corretor."
            action={{
              label: "Voltar à página inicial",
              onClick: onGoHome || (() => navigate('/')),
              variant: "outline"
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

// Empty state para perfil sem imóveis (página pública)
export const ProfileNoPropertiesState = () => (
  <div className="py-8 px-4 bg-muted/30 rounded-xl border border-border text-center">
    <Home className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
    <h3 className="text-lg font-semibold text-foreground mb-2">Nenhum imóvel disponível no momento</h3>
    <p className="text-sm text-muted-foreground max-w-md mx-auto">
      Este corretor ainda não cadastrou imóveis aqui, mas você pode falar com ele pelo WhatsApp para ver opções disponíveis.
    </p>
  </div>
);
