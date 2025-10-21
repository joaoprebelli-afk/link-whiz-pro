import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Circle, User, Home, Zap, ExternalLink, Pencil } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

interface OnboardingChecklistProps {
  hasBioCompleted: boolean;
  hasImoveis: boolean;
  hasTestedWebhook: boolean;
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
      label: "Adicione sua foto e preencha sua bio profissional",
      completed: hasBioCompleted
    },
    {
      id: 2,
      icon: Home,
      label: "Cadastre pelo menos 1 imóvel em 'Meus Imóveis'",
      completed: hasImoveis
    },
    {
      id: 3,
      icon: Zap,
      label: "Teste sua automação de leads clicando em 'Testar Conexão'",
      completed: hasTestedWebhook
    }
  ];

  const completedSteps = steps.filter(step => step.completed).length;
  const progress = (completedSteps / steps.length) * 100;

  // Show success message if bio is completed
  if (hasBioCompleted && primarySlug) {
    return (
      <Card className="border-primary/30 bg-gradient-to-br from-card to-primary/5">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-primary" />
            <span>✅ Sua bio foi publicada com sucesso!</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground mb-4">
            Seu perfil profissional está online e pronto para receber visitantes.
          </p>
          <Button
            onClick={() => window.open(`/${primarySlug}`, '_blank')}
            className="w-full bg-primary hover:bg-primary/90"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Ver meu perfil público
          </Button>
          <Button
            onClick={() => {
              document.getElementById('bio-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            variant="outline"
            className="w-full"
          >
            <Pencil className="w-4 h-4 mr-2" />
            Alterar Minha Bio
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Don't show if all steps are completed
  if (completedSteps === steps.length) {
    return null;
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
        // Go to leads tab (webhook testing is there)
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
    <Card className="border-primary/30 bg-gradient-to-br from-card to-primary/5">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center justify-between">
          <span>🚀 Comece em 3 passos</span>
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
                <Icon className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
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
