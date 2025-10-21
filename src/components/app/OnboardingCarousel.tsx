import { Card } from "@/components/ui/card";
import { CheckCircle2, Circle } from "lucide-react";
import { Link } from "react-router-dom";

interface OnboardingCarouselProps {
  hasBioCompleted: boolean;
  hasImoveis: boolean;
  primarySlug: string | null;
}

export const OnboardingCarousel = ({ 
  hasBioCompleted, 
  hasImoveis,
  primarySlug
}: OnboardingCarouselProps) => {
  const steps = [
    {
      id: 1,
      label: "Adicione sua foto e preencha sua bio",
      completed: hasBioCompleted,
      targetId: "bio-section"
    },
    {
      id: 2,
      label: "Cadastre ao menos 1 imóvel",
      completed: hasImoveis,
      targetId: "imoveis-tab"
    },
    {
      id: 3,
      label: "Compartilhe seu link",
      completed: hasBioCompleted && hasImoveis,
      href: primarySlug ? `/${primarySlug}` : undefined
    }
  ];

  const allCompleted = steps.every(step => step.completed);

  if (allCompleted) return null;

  const scrollToSection = (targetId: string) => {
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold mb-3">Comece em 3 passos</h2>
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
        {steps.map((step) => (
          <Card
            key={step.id}
            className="flex-shrink-0 w-64 p-4 cursor-pointer hover:border-primary/50 transition-colors snap-start"
            onClick={() => {
              if (step.targetId) {
                scrollToSection(step.targetId);
              } else if (step.href) {
                window.open(step.href, '_blank');
              }
            }}
          >
            <div className="flex items-start gap-3">
              {step.completed ? (
                <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-medium leading-tight">
                  Passo {step.id}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {step.label}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
