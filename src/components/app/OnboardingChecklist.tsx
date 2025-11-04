import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Circle, User, Home, ClipboardList, ExternalLink, Pencil } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface OnboardingChecklistProps {
  hasBioCompleted: boolean;
  hasImoveis: boolean;
  hasTestedWebhook: boolean; // Now represents hasLeads
  primarySlug?: string | null;
}

export const OnboardingChecklist = ({ 
  hasBioCompleted, 
  hasImoveis, 
  hasTestedWebhook,
  primarySlug
}: OnboardingChecklistProps) => {
  const steps = [
    {
      id: 1,
      icon: User,
      emoji: "🪪",
      label: "Adicione sua foto e complete sua bio profissional",
      completed: hasBioCompleted
    },
    {
      id: 2,
      icon: Home,
      emoji: "🏠",
      label: "Cadastre pelo menos 1 imóvel no módulo 'Meus Imóveis'",
      completed: hasImoveis
    },
    {
      id: 3,
      icon: ClipboardList,
      emoji: "📋",
      label: "Adicione leads manualmente para começar seus atendimentos",
      completed: hasTestedWebhook // This now checks if user has leads
    }
  ];

  const completedSteps = steps.filter(step => step.completed).length;
  const progress = (completedSteps / steps.length) * 100;
  
  // Perfil completo = bio completa OU pelo menos 1 imóvel
  const profileComplete = hasBioCompleted || hasImoveis;
  const allCompleted = completedSteps === steps.length;

  // Show success message if all completed
  if (allCompleted && primarySlug) {
    return (
      <Card className="border-primary/30 bg-gradient-to-br from-card to-primary/5 mb-6">
        <CardContent className="py-6">
          <div className="flex flex-col items-center text-center gap-4">
            <Badge variant="default" className="text-base px-4 py-2">
              ✅ Perfil configurado com sucesso!
            </Badge>
            <p className="text-sm text-muted-foreground">
              Parabéns! Você completou todos os passos iniciais. Seu perfil está pronto para receber clientes.
            </p>
            <Button
              onClick={() => window.open(`/${primarySlug}`, '_blank')}
              className="bg-primary hover:bg-primary/90"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Ver meu perfil público
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show success message if profile is complete (bio OR imóvel) (intermediate state)
  if (profileComplete && primarySlug && !allCompleted) {
    return (
      <Card className="border-primary/30 bg-gradient-to-br from-card to-primary/5 mb-6">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-primary" />
            <span>✅ Perfil completo! Adicione leads para mais features</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground mb-4">
            Seu perfil profissional está online e pronto para receber visitantes.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={() => window.open(`/${primarySlug}`, '_blank')}
              className="flex-1 bg-primary hover:bg-primary/90"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Ver perfil
            </Button>
            <Button
              onClick={() => {
                const leadsTab = document.querySelector('button[value="leads"]') as HTMLButtonElement;
                if (leadsTab) {
                  leadsTab.click();
                  setTimeout(() => {
                    const tabsSection = document.querySelector('[role="tablist"]');
                    tabsSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 150);
                }
              }}
              variant="outline"
              className="flex-1"
            >
              <ClipboardList className="w-4 h-4 mr-2" />
              Adicionar Leads
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleStepClick = (stepId: number) => {
    switch(stepId) {
      case 1:
        // Go to bio section
        document.getElementById('bio-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 2:
        // Click on Imóveis tab
        const imoveisTab = document.querySelector('button[value="imoveis"]') as HTMLButtonElement;
        if (imoveisTab) {
          imoveisTab.click();
          setTimeout(() => {
            const tabsSection = document.querySelector('[role="tablist"]');
            tabsSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 150);
        }
        break;
      case 3:
        // Go to leads tab to add leads manually
        const leadsTab = document.querySelector('button[value="leads"]') as HTMLButtonElement;
        if (leadsTab) {
          leadsTab.click();
          setTimeout(() => {
            const tabsSection = document.querySelector('[role="tablist"]');
            tabsSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 150);
        }
        break;
    }
  };

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-card to-primary/5 mb-6">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center justify-between">
          <span>🚀 Comece em 3 passos simples</span>
          <span className="text-sm font-normal text-muted-foreground">
            {completedSteps} de {steps.length}
          </span>
        </CardTitle>
        <Progress value={progress} className="h-2 mt-2" />
      </CardHeader>
      <CardContent className="space-y-3">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.id}
              onClick={() => !step.completed && handleStepClick(step.id)}
              disabled={step.completed}
              className={`w-full flex items-start gap-3 p-3 rounded-lg transition-all text-left ${
                step.completed 
                  ? 'bg-primary/10 border border-primary/30 cursor-default' 
                  : 'bg-muted/30 hover:bg-muted/50 cursor-pointer'
              }`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {step.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                ) : (
                  <Circle className="w-5 h-5 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 flex items-start gap-2">
                <span className="text-lg flex-shrink-0">{step.emoji}</span>
                <p className={`text-sm leading-relaxed ${
                  step.completed ? 'text-foreground' : 'text-muted-foreground'
                }`}>
                  {step.label}
                </p>
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
};
